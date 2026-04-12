import csv
import io
import json
from typing import Any, Dict, List

from fastapi import HTTPException, status, BackgroundTasks
from server.db.supabase_client import get_supabase
from server.schemas.metrics import MetricCreate, FeatureStatCreate
from server.services.detection import run_detection
import httpx
import asyncio

supabase = get_supabase()

def _ensure_single_row(result, entity_name: str) -> dict:
    if not result.data:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Database did not return the expected {entity_name} row.",
        )
    return result.data[0]

def _cleanup_metric(metric_id: int) -> None:
    supabase.table("feature_stats").delete().eq("metric_id", metric_id).execute()
    supabase.table("metrics").delete().eq("id", metric_id).execute()

def _get_or_create_model(model_name: str) -> int:
    model_response = supabase.table("models").select("id").eq("name", model_name).limit(1).execute()
    if model_response.data:
        return model_response.data[0]["id"]

    try:
        model_result = supabase.table("models").insert({"name": model_name}).execute()
        return _ensure_single_row(model_result, "model")["id"]
    except Exception as exc:
        retry_response = supabase.table("models").select("id").eq("name", model_name).limit(1).execute()
        if retry_response.data:
            return retry_response.data[0]["id"]
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to create model '{model_name}': {exc}",
        ) from exc

def _insert_events(events: list[dict]) -> None:
    if not events:
        return
    try:
        supabase.table("events").insert(events).execute()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to persist detection events: {exc}",
        ) from exc

async def _dispatch_webhooks(events: List[dict]) -> None:
    """Dispatches event notifications to all active webhooks asynchronously."""
    high_severity_events = [e for e in events if e.get("severity") == "high"]
    if not high_severity_events:
        return

    try:
        webhooks_res = supabase.table("webhooks").select("url").eq("is_active", True).execute()
        urls = [row["url"] for row in webhooks_res.data] if webhooks_res.data else []
        
        if not urls:
            return

        async with httpx.AsyncClient() as client:
            tasks = []
            for event in high_severity_events:
                for url in urls:
                    # Send simplified alert payload or full JSON
                    tasks.append(client.post(url, json={
                        "alert": "🚨 DriftAssist: HIGH SEVERITY DRIFT DETECTED",
                        "model_id": event.get("model_id"),
                        "event_type": event.get("event_type"),
                        "description": event.get("description"),
                        "timestamp": event.get("timestamp"),
                        "metadata": event.get("metadata")
                    }, timeout=5.0))
            
            # Use gather to send all in parallel, ignore failures to ensure ingestion completes
            await asyncio.gather(*tasks, return_exceptions=True)
    except Exception as e:
        # We don't want webhook failures to crash ingestion
        print(f"Webhook dispatch failed: {str(e)}")

def process_metric_ingestion(data: MetricCreate, background_tasks: BackgroundTasks = None) -> Dict[str, Any]:
    """
    Core ingestion logic shared by live entry and bulk upload.
    """
    model_id = _get_or_create_model(data.model_name)

    try:
        # Fetch history for detection
        history_response = supabase.table("metrics")\
            .select("*, feature_stats(*)")\
            .eq("model_id", model_id)\
            .order("timestamp", desc=True)\
            .limit(50)\
            .execute()
        history = history_response.data or []

        # Insert Metric
        metric_result = supabase.table("metrics").insert({
            "model_id": model_id,
            "model_version": data.model_version,
            "accuracy": data.accuracy
        }).execute()
        metric = _ensure_single_row(metric_result, "metric")
        metric_id = metric["id"]

        # Insert Feature Stats
        feature_stats_data = [
            {
                "metric_id": metric_id,
                "feature_name": stat.feature_name,
                "mean": stat.mean,
                "std": stat.std
            } for stat in data.feature_stats
        ]

        if feature_stats_data:
            try:
                supabase.table("feature_stats").insert(feature_stats_data).execute()
            except Exception as exc:
                _cleanup_metric(metric_id)
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail=f"Failed to persist feature statistics: {exc}",
                ) from exc

        # Run Detection
        current_metrics_payload = {
            "accuracy": data.accuracy,
            "feature_stats": [{"feature_name": s.feature_name, "mean": s.mean, "std": s.std} for s in data.feature_stats]
        }
        detected_events = run_detection(model_id, current_metrics_payload, history)
        for event in detected_events:
            event["model_version"] = data.model_version
        _insert_events(detected_events)
        
        # Async dispatch webhooks without blocking the main response
        if background_tasks:
            background_tasks.add_task(_dispatch_webhooks, detected_events)
        else:
            # Fallback for manual scripts / tests without FastAPI context
            try:
                loop = asyncio.get_running_loop()
                loop.create_task(_dispatch_webhooks(detected_events))
            except RuntimeError:
                # No loop running, just run it or ignore (since it's background alerts)
                pass

        return metric
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Ingestion failed: {exc}",
        ) from exc

def parse_csv_metrics(content: str) -> List[MetricCreate]:
    """
    Parses a flat CSV into MetricCreate objects.
    Expected format: model_name, model_version, accuracy, feature1_mean, feature1_std, feature2_mean...
    """
    metrics = []
    reader = csv.DictReader(io.StringIO(content))
    
    for row in reader:
        try:
            model_name = row.get("model_name")
            model_version = row.get("model_version", "1.0.0")
            accuracy = float(row.get("accuracy", 0))
            
            # Extract features (pairs of _mean and _std)
            feature_stats = []
            features_found = set()
            for key in row.keys():
                if key.endswith("_mean"):
                    fname = key.replace("_mean", "")
                    std_key = f"{fname}_std"
                    if std_key in row:
                        feature_stats.append(FeatureStatCreate(
                            feature_name=fname,
                            mean=float(row[key]),
                            std=float(row[std_key])
                        ))
            
            metrics.append(MetricCreate(
                model_name=model_name,
                model_version=model_version,
                accuracy=accuracy,
                feature_stats=feature_stats
            ))
        except (ValueError, TypeError) as e:
            # Skip invalid rows or re-raise? For bulk, skip and report or fail fast.
            # Here we let it fail fast if the structure is wrong.
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid data in CSV row: {e}"
            )
            
    return metrics

def parse_jsonl_metrics(content: str) -> List[MetricCreate]:
    """
    Parses a JSONL file into MetricCreate objects.
    """
    metrics = []
    lines = content.strip().split("\n")
    for line in lines:
        if not line.strip():
            continue
        try:
            data = json.loads(line)
            metrics.append(MetricCreate(**data))
        except (json.JSONDecodeError, ValueError) as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid JSON in log file: {e}"
            )
    return metrics
