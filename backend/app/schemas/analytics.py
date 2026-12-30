from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel


class NegativeReviewItem(BaseModel):
    id: UUID
    customer_name: Optional[str] = None
    rating: int
    feedback_text: Optional[str] = None
    issue_tag: Optional[str] = None
    ai_reply_draft: Optional[str] = None
    status: str
    created_at: datetime


class AnalyticsResponse(BaseModel):
    business_id: UUID
    total_reviews: int
    average_rating: float
    sentiment_counts: dict[str, int]
    issue_tag_counts: dict[str, int]
    google_redirects: int
    google_redirect_rate_pct: float
    total_chat_messages: int
    unique_chat_sessions: int
    open_negative_reviews: list[NegativeReviewItem]