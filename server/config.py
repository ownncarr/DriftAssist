import os
from dataclasses import dataclass
from functools import lru_cache
from typing import List, Optional

from dotenv import load_dotenv

load_dotenv()


def _split_csv(value: Optional[str]) -> list[str]:
    if not value:
        return []
    return [item.strip() for item in value.split(",") if item.strip()]


@dataclass(frozen=True)
class Settings:
    app_env: str
    supabase_url: str
    supabase_key: str
    google_api_key: Optional[str]
    api_key: Optional[str]
    cors_allow_origins: list[str]
    read_limit_max: int
    write_requests_per_minute: int
    read_requests_per_minute: int

    @property
    def require_auth(self) -> bool:
        return self.app_env.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    app_env = os.getenv("APP_ENV", "development").lower()
    supabase_url = os.getenv("SUPABASE_URL", "").strip()
    supabase_key = os.getenv("SUPABASE_KEY", "").strip()
    google_api_key = os.getenv("GOOGLE_API_KEY", "").strip() or None
    api_key = os.getenv("DRIFTASSIST_API_KEY", "").strip() or None

    if not supabase_url or not supabase_key:
        raise RuntimeError("SUPABASE_URL and SUPABASE_KEY must be configured before startup.")

    if app_env == "production" and not api_key:
        raise RuntimeError("DRIFTASSIST_API_KEY must be configured when APP_ENV=production.")

    default_origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "http://localhost",
    ]
    cors_allow_origins = _split_csv(os.getenv("CORS_ALLOW_ORIGINS")) or default_origins

    return Settings(
        app_env=app_env,
        supabase_url=supabase_url,
        supabase_key=supabase_key,
        google_api_key=google_api_key,
        api_key=api_key,
        cors_allow_origins=cors_allow_origins,
        read_limit_max=int(os.getenv("READ_LIMIT_MAX", "200")),
        write_requests_per_minute=int(os.getenv("WRITE_REQUESTS_PER_MINUTE", "60")),
        read_requests_per_minute=int(os.getenv("READ_REQUESTS_PER_MINUTE", "180")),
    )
