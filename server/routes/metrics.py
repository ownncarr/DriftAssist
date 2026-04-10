from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, Query, status

from server.config import get_settings
from server.db.supabase_client import get_supabase
from server.schemas.metrics import MetricCreate, MetricResponse, ModelResponse
from server.schemas.events import EventResponse
from server.services.detection import run_detection
from server.security import RateLimitRule, rate_limit, require_api_key

router = APIRouter()
supabase = get_supabase()
settings = get_settings()

ReadLimit = Annotated[int, Query(ge=1)]
WriteProtection = [Depends(require_api_key), rate_limit(RateLimitRule("write", settings.write_requests_per_minute))]
ReadProtection = [Depends(require_api_key), rate_limit(RateLimitRule("read", settings.read_requests_per_minute))]


def _cleanup_metric(metric_id: int) -> None:
    supabase.table("feature_stats").delete().eq("metric_id", metric_id).execute()
    supabase.table("metrics").delete().eq("id", metric_id).execute()


def _ensure_single_row(result, entity_name: str) -> dict:
    if not result.data:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Database did not return the expected {entity_name} row.",
        )
    return result.data[0]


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

@router.post("/log-metrics")
def log_metrics(
    data: MetricCreate,
    _auth: None = Depends(require_api_key),
    _limit: None = rate_limit(RateLimitRule("write", settings.write_requests_per_minute)),
):
    model_id = _get_or_create_model(data.model_name)

    try:
        history_response = supabase.table("metrics")\
            .select("*, feature_stats(*)")\
            .eq("model_id", model_id)\
            .order("timestamp", desc=True)\
            .limit(50)\
            .execute()
        history = history_response.data or []

        metric_result = supabase.table("metrics").insert({
            "model_id": model_id,
            "model_version": data.model_version,
            "accuracy": data.accuracy
        }).execute()
        metric = _ensure_single_row(metric_result, "metric")
        metric_id = metric["id"]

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

        current_metrics = {
            "accuracy": data.accuracy,
            "feature_stats": [{"feature_name": s.feature_name, "mean": s.mean, "std": s.std} for s in data.feature_stats]
        }
        detected_events = run_detection(model_id, current_metrics, history)
        for event in detected_events:
            event["model_version"] = data.model_version
        _insert_events(detected_events)

        return metric
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Telemetry ingestion failed: {exc}",
        ) from exc

@router.get("/metrics", response_model=List[MetricResponse], dependencies=ReadProtection)
def get_metrics(model_name: str | None = None, limit: ReadLimit = 100):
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

        result = query.order("timestamp", desc=False).limit(limit).execute()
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
