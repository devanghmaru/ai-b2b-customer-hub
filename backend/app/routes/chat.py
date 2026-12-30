from uuid import UUID
from fastapi import APIRouter, HTTPException, status
from app.database import get_supabase_client
from app.schemas.chat import ChatLogResponse, ChatRequest, ChatTurnResponse
from app.services.ai_service import generate_chat_reply

router = APIRouter(prefix="/chat", tags=["Chat"])


@router.post("", response_model=ChatTurnResponse, status_code=status.HTTP_201_CREATED)
def send_chat_message(payload: ChatRequest):
    supabase = get_supabase_client()

    # 1. Verify business exists and load context
    biz_res = (
        supabase.table("businesses")
        .select("id, name, business_info")
        .eq("id", str(payload.business_id))
        .limit(1)
        .execute()
    )
    if not biz_res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business not found.",
        )

    business = biz_res.data[0]

    # 2. Save customer message
    customer_insert = (
        supabase.table("chat_logs")
        .insert(
            {
                "business_id": str(payload.business_id),
                "session_id": payload.session_id,
                "sender": "customer",
                "message": payload.message,
            }
        )
        .execute()
    )
    if not customer_insert.data:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save customer message.",
        )

    # 3. Generate AI reply from business context
    ai_reply_text = generate_chat_reply(
        business_name=business["name"],
        business_info=business.get("business_info"),
        user_message=payload.message,
    )

    # 4. Save AI reply
    ai_insert = (
        supabase.table("chat_logs")
        .insert(
            {
                "business_id": str(payload.business_id),
                "session_id": payload.session_id,
                "sender": "ai",
                "message": ai_reply_text,
            }
        )
        .execute()
    )
    if not ai_insert.data:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save AI reply.",
        )

    return {
        "session_id": payload.session_id,
        "reply": ai_reply_text,
        "customer_log": customer_insert.data[0],
        "ai_log": ai_insert.data[0],
    }


@router.get("/{business_id}/{session_id}", response_model=list[ChatLogResponse])
def get_chat_history(business_id: UUID, session_id: str):
    supabase = get_supabase_client()
    result = (
        supabase.table("chat_logs")
        .select("*")
        .eq("business_id", str(business_id))
        .eq("session_id", session_id)
        .order("created_at", desc=False)
        .execute()
    )
    return result.data or []