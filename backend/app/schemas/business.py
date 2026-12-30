from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, Field


class BusinessCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    slug: str = Field(..., min_length=2, max_length=80, pattern=r"^[a-z0-9-]+$")
    category: Optional[str] = Field(default=None, max_length=60)
    google_review_link: Optional[str] = None
    business_info: Optional[str] = None


class BusinessResponse(BaseModel):
    id: UUID
    name: str
    slug: str
    category: Optional[str] = None
    google_review_link: Optional[str] = None
    business_info: Optional[str] = None
    created_at: datetime