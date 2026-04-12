from typing import List, Annotated
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from server.db.supabase_client import get_supabase
from server.security import require_api_key, rate_limit, RateLimitRule
from server.config import get_settings

router = APIRouter()
settings = get_settings()
supabase = get_supabase()

WriteProtection = [Depends(require_api_key), rate_limit(RateLimitRule("write", settings.write_requests_per_minute))]
ReadProtection = [Depends(require_api_key), rate_limit(RateLimitRule("read", settings.read_requests_per_minute))]

class WebhookCreate(BaseModel):
    name: str
    url: str

class WebhookResponse(BaseModel):
    id: int
    name: str
    url: str
    is_active: bool

@router.get("/webhooks", response_model=List[WebhookResponse], dependencies=ReadProtection)
def get_webhooks():
    try:
        result = supabase.table("webhooks").select("*").execute()
        return result.data or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/webhooks", response_model=WebhookResponse, dependencies=WriteProtection)
def add_webhook(data: WebhookCreate):
    try:
        result = supabase.table("webhooks").insert({
            "name": data.name,
            "url": data.url,
            "is_active": True
        }).execute()
        return result.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/webhooks/{id}", dependencies=WriteProtection)
def delete_webhook(id: int):
    try:
        supabase.table("webhooks").delete().eq("id", id).execute()
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/webhooks/{id}/toggle", dependencies=WriteProtection)
def toggle_webhook(id: int, active: bool):
    try:
        result = supabase.table("webhooks").update({"is_active": active}).eq("id", id).execute()
        return result.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# --- PLATFORM GOVERNANCE ---

@router.get("/platform", dependencies=ReadProtection)
def get_platform_settings():
    try:
        result = supabase.table("configuration").select("value").eq("id", "platform").limit(1).execute()
        if not result.data:
            # Default fallback if table is empty but exists
            return {"isHighSensitivity": False, "isMLValidated": True}
        return result.data[0]["value"]
    except Exception as e:
        # If table doesn't exist yet, return defaults
        return {"isHighSensitivity": False, "isMLValidated": True}

@router.post("/platform", dependencies=WriteProtection)
def update_platform_settings(data: dict):
    try:
        result = supabase.table("configuration").upsert({
            "id": "platform",
            "value": data
        }).execute()
        return result.data[0]["value"]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update settings: {str(e)}")
