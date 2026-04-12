from typing import Annotated, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status, UploadFile, File, BackgroundTasks

from server.config import get_settings
from server.schemas.metrics import MetricCreate, MetricResponse, ModelResponse
from server.schemas.events import EventResponse
from server.security import RateLimitRule, rate_limit, require_api_key
from server.services.ingestion import (
    process_metric_ingestion, 
    parse_csv_metrics, 
    parse_jsonl_metrics,
    supabase
)
from server.services.conversion import convert_logs_with_ai

router = APIRouter()
settings = get_settings()

ReadLimit = Annotated[int, Query(ge=1)]
WriteProtection = [Depends(require_api_key), rate_limit(RateLimitRule("write", settings.write_requests_per_minute))]
ReadProtection = [Depends(require_api_key), rate_limit(RateLimitRule("read", settings.read_requests_per_minute))]

@router.post("/log-metrics")
def log_metrics(
    data: MetricCreate,
    background_tasks: BackgroundTasks,
    _auth: None = Depends(require_api_key),
    _limit: None = rate_limit(RateLimitRule("write", settings.write_requests_per_minute)),
):
    return process_metric_ingestion(data, background_tasks)

@router.post("/upload-metrics")
async def upload_metrics(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    _auth: None = Depends(require_api_key),
    _limit: None = rate_limit(RateLimitRule("write", settings.write_requests_per_minute)),
):
    """
    Accepts CSV, LOG, or TXT files for bulk metric ingestion.
    """
    filename = file.filename or ""
    content = (await file.read()).decode("utf-8")
    
    metrics_to_process = []
    
    if filename.endswith(".csv"):
        metrics_to_process = parse_csv_metrics(content)
    elif filename.endswith(".log") or filename.endswith(".txt"):
        # Try AI conversion for unstructured logs
        metrics_to_process = await convert_logs_with_ai(content)
        
        if not metrics_to_process:
            # Fallback to JSONL if AI returns nothing and content looks like JSONL
            if content.strip().startswith("{") or content.strip().startswith("["):
                metrics_to_process = parse_jsonl_metrics(content)
            
        if not metrics_to_process:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="The AI engine could not extract any valid telemetry snapshots from this file. Ensure the log contains recognizable metrics like 'accuracy', 'acc', or 'loss'."
            )
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file format ({filename}). Use .csv, .log, or .txt."
        )

    results = []
    errors = []
    
    for i, metric_data in enumerate(metrics_to_process):
        try:
            res = process_metric_ingestion(metric_data, background_tasks)
            results.append(res)
        except Exception as e:
            errors.append(f"Snapshot #{i+1}: {str(e)}")
            
    if not results and errors:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Parsed {len(metrics_to_process)} snapshots, but all failed to persist: {'; '.join(errors[:3])}"
        )
            
    return {
        "processed": len(results),
        "failed": len(errors),
        "errors": errors if errors else None
    }

@router.get("/metrics", response_model=List[MetricResponse], dependencies=ReadProtection)
def get_metrics(model_name: Optional[str] = None, limit: ReadLimit = 100):
    query = supabase.table("metrics").select("*, feature_stats(*)")

    if limit > settings.read_limit_max:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"limit must be <= {settings.read_limit_max}.",
        )

    try:
        if model_name:
            model_response = supabase.table("models").select("id").eq("name", model_name).limit(1).execute()
            if model_response.data:
                query = query.eq("model_id", model_response.data[0]["id"])
            else:
                return []

        result = query.order("timestamp", desc=True).limit(limit).execute()
        return result.data or []
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to fetch metrics: {exc}",
        ) from exc

@router.get("/events", response_model=List[EventResponse], dependencies=ReadProtection)
def get_events(limit: ReadLimit = 50):
    if limit > settings.read_limit_max:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"limit must be <= {settings.read_limit_max}.",
        )

    try:
        result = supabase.table("events")\
            .select("*")\
            .order("timestamp", desc=True)\
            .limit(limit)\
            .execute()
        return result.data or []
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to fetch events: {exc}",
        ) from exc

@router.post("/events/{event_id}/explain", dependencies=WriteProtection)
async def explain_event(event_id: int):
    from server.services.explanation import get_explanation
    return await get_explanation(event_id)

@router.post("/events/{id}/acknowledge", dependencies=WriteProtection)
def acknowledge_event(id: int):
    try:
        supabase.table("events").update({"is_acknowledged": True}).eq("id", id).execute()
        return {"status": "success", "event_id": id}
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to acknowledge event: {exc}",
        ) from exc

@router.get("/models", response_model=List[ModelResponse], dependencies=ReadProtection)
def get_models():
    try:
        result = supabase.table("models").select("*").order("name").execute()
        return result.data or []
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to fetch models: {exc}",
        ) from exc

@router.post("/models", response_model=ModelResponse, dependencies=WriteProtection)
def register_model(name: str):
    try:
        result = supabase.table("models").insert({"name": name}).execute()
        return _ensure_single_row(result, "model")
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to register model: {exc}",
        ) from exc

@router.delete("/models/{id}", dependencies=WriteProtection)
def delete_model(id: int):
    try:
        # Check if model exists
        check = supabase.table("models").select("id").eq("id", id).execute()
        if not check.data:
            raise HTTPException(status_code=404, detail="Model not found")

        # Supabase/PostgREST usually handles cascading if configured. 
        # If not, metrics, feature_stats, and events must be cleared first.
        # To be safe and explicit:
        supabase.table("metrics").delete().eq("model_id", id).execute()
        supabase.table("events").delete().eq("model_id", id).execute()
        
        # Finally delete the model
        supabase.table("models").delete().eq("id", id).execute()
        
        return {"status": "success", "message": f"Model {id} and all associated data purged."}
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to delete model: {exc}",
        ) from exc
@router.post("/simulation/start")
def start_simulation():
    import subprocess
    import sys
    import os
    import logging
    
    logger = logging.getLogger("uvicorn.error")
    
    try:
        # Run the simulator script in a separate process
        # We use sys.executable to ensure we use the same venv
        cwd = os.getcwd()
        script_path = os.path.join(cwd, "pipeline", "simulator.py")
        
        logger.info(f"Triggering simulation at: {script_path}")
        logger.info(f"Using python executable: {sys.executable}")
        
        if not os.path.exists(script_path):
            logger.error(f"Simulator script not found at {script_path}")
            raise HTTPException(status_code=404, detail=f"Simulator script not found at {script_path}")

        # Ensure we are passing the environment correctly
        process_env = os.environ.copy()
        
        subprocess.Popen(
            [sys.executable, script_path],
            cwd=cwd,
            env=process_env
        )
        
        return {"status": "success", "message": "Simulation sequence initiated"}
    except Exception as exc:
        logger.exception("Failed to start simulation")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to start simulation: {str(exc)}",
        )
