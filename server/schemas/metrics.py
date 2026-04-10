from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from typing import List

class FeatureStatCreate(BaseModel):
    feature_name: str = Field(min_length=1, max_length=128)
    mean: float
    std: float = Field(ge=0)

class MetricCreate(BaseModel):
    model_name: str = Field(min_length=1, max_length=128)
    model_version: str = Field(default="1.0.0", min_length=1, max_length=64)
    accuracy: float = Field(ge=0, le=1)
    feature_stats: List[FeatureStatCreate] = Field(default_factory=list, max_length=100)

    @field_validator("feature_stats")
    @classmethod
    def ensure_unique_feature_names(cls, value: List[FeatureStatCreate]) -> List[FeatureStatCreate]:
        names = [item.feature_name for item in value]
        if len(names) != len(set(names)):
            raise ValueError("feature_stats must not contain duplicate feature_name values.")
        return value

class FeatureStatResponse(BaseModel):
    id: int
    feature_name: str
    mean: float
    std: float

    class Config:
        from_attributes = True

class MetricResponse(BaseModel):
    id: int
    accuracy: float
    timestamp: datetime
    model_id: int
    feature_stats: List[FeatureStatResponse]

    class Config:
        from_attributes = True

class ModelResponse(BaseModel):
    id: int
    name: str
    created_at: datetime

    class Config:
        from_attributes = True
