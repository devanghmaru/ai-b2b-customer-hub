from datetime import datetime
from typing import Literal
from uuid import UUID
from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    business_id: UUID
    session_id: str = Field(..., min_length=2, max_length=120)
    message: str = Field(..., min_length=1, max_length=2000)


class ChatLogResponse(BaseModel):
    id: UUID
    business_id: UUID
    session_id: str
    sender: Literal["customer", "ai"]
    message: str
    created_at: datetime


class ChatTurnResponse(BaseModel):
    session_id: str
    reply: str
    customer_log: ChatLogResponse
    ai_log: ChatLogResponse