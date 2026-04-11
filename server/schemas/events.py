from pydantic import BaseModel
from datetime import datetime
from typing import Optional, Dict

class EventResponse(BaseModel):
    id: int
    model_id: int
    model_version: Optional[str] = None
    event_type: str
    severity: str
    description: str
    timestamp: datetime
    is_acknowledged: bool = False
    metadata: Optional[Dict] = None

    class Config:
        from_attributes = True
