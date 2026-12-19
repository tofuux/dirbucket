from typing import Optional
from pydantic import BaseModel, Field


class RetrievalRequest(BaseModel):
    query: str = Field(min_length=1, max_length=10000)
    top_k: int = Field(default=5, ge=1, le=20)
    generate_answer: bool = True


class AttributionRequest(BaseModel):
    text: str = Field(min_length=1, max_length=100000)
    top_k: int = Field(default=10, ge=1, le=20)


class WatermarkScoreRequest(BaseModel):
    text: str = Field(min_length=1, max_length=100000)
    provider_id: Optional[str] = None
