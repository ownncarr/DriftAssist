import time
from collections import defaultdict, deque
from typing import Optional
from dataclasses import dataclass
from threading import Lock

from fastapi import Depends, Header, HTTPException, Request, status

from server.config import get_settings


def require_api_key(x_api_key: Optional[str] = Header(default=None)) -> None:
    settings = get_settings()

    if not settings.require_auth:
        return

    if not x_api_key or x_api_key != settings.api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="A valid x-api-key header is required.",
        )


@dataclass(frozen=True)
class RateLimitRule:
    key: str
    requests_per_minute: int


class InMemoryRateLimiter:
    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, bucket: str, limit: int) -> None:
        now = time.time()
        window_start = now - 60

        with self._lock:
            timestamps = self._buckets[bucket]
            while timestamps and timestamps[0] < window_start:
                timestamps.popleft()

            if len(timestamps) >= limit:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Rate limit exceeded. Please retry shortly.",
                )

            timestamps.append(now)


rate_limiter = InMemoryRateLimiter()


def rate_limit(rule: RateLimitRule):
    def dependency(request: Request) -> None:
        client_host = request.client.host if request.client else "unknown"
        bucket = f"{rule.key}:{client_host}"
        rate_limiter.check(bucket, rule.requests_per_minute)

    return Depends(dependency)
