from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, Field


class ReviewCreate(BaseModel):
    business_id: UUID
    customer_name: Optional[str] = Field(default=None, max_length=120)
    customer_contact: Optional[str] = Field(default=None, max_length=120)
    rating: int = Field(..., ge=1, le=5)
    feedback_text: Optional[str] = Field(default=None, max_length=2000)


class ReviewResponse(BaseModel):
    id: UUID
    business_id: UUID
    customer_name: Optional[str] = None
    customer_contact: Optional[str] = None
    rating: int
    feedback_text: Optional[str] = None
    redirected_to_google: bool
    sentiment: Optional[str] = None
    issue_tag: Optional[str] = None
    ai_reply_draft: Optional[str] = None
    status: str
    created_at: datetime
    google_review_redirect_url: Optional[str] = None