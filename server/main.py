from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from server.config import get_settings
from server.routes import metrics, settings as settings_router

settings = get_settings()
app = FastAPI(title="DriftAssist API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_allow_origins,  
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type", "X-API-Key", "x-api-key"],
)

app.include_router(metrics.router, prefix="/api", tags=["metrics"])
app.include_router(settings_router.router, prefix="/api", tags=["settings"])

@app.get("/")
def read_root():
    return {
        "message": "DriftAssist API is running",
        "environment": settings.app_env,
        "llm_enabled": bool(settings.google_api_key),
    }
