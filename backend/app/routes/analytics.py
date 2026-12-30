from collections import Counter
from uuid import UUID
from fastapi import APIRouter, HTTPException, status
from app.database import get_supabase_client
from app.schemas.analytics import AnalyticsResponse

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/{business_id}", response_model=AnalyticsResponse)
def get_business_analytics(business_id: UUID):
    supabase = get_supabase_client()
    biz_id_str = str(business_id)

    # 1. Verify business exists
    biz_res = (
        supabase.table("businesses")
        .select("id")
        .eq("id", biz_id_str)
        .limit(1)
        .execute()
    )
    if not biz_res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business not found.",
        )

    # 2. Fetch reviews
    reviews_res = (
        supabase.table("reviews")
        .select(
            "id, customer_name, rating, feedback_text, redirected_to_google, "
            "sentiment, issue_tag, ai_reply_draft, status, created_at"
        )
        .eq("business_id", biz_id_str)
        .order("created_at", desc=True)
        .execute()
    )
    reviews = reviews_res.data or []

    total_reviews = len(reviews)
    avg_rating = (
        round(sum(r["rating"] for r in reviews) / total_reviews, 2)
        if total_reviews > 0
        else 0.0
    )

    sentiment_counter = Counter(
        (r.get("sentiment") or "unknown").lower() for r in reviews
    )
    issue_counter = Counter(
        (r.get("issue_tag") or "other").lower() for r in reviews
    )

    google_redirects = sum(1 for r in reviews if r.get("redirected_to_google"))
    redirect_rate_pct = (
        round((google_redirects / total_reviews) * 100, 1)
        if total_reviews > 0
        else 0.0
    )

    open_negative = [
        r
        for r in reviews
        if r.get("rating", 5) <= 2 and (r.get("status") or "open") == "open"
    ]

    # 3. Fetch chat logs stats
    chats_res = (
        supabase.table("chat_logs")
        .select("session_id")
        .eq("business_id", biz_id_str)
        .execute()
    )
    chats = chats_res.data or []
    total_chat_messages = len(chats)
    unique_sessions = len({c["session_id"] for c in chats if c.get("session_id")})

    return {
        "business_id": business_id,
        "total_reviews": total_reviews,
        "average_rating": avg_rating,
        "sentiment_counts": {
            "positive": sentiment_counter.get("positive", 0),
            "neutral": sentiment_counter.get("neutral", 0),
            "negative": sentiment_counter.get("negative", 0),
        },
        "issue_tag_counts": dict(issue_counter),
        "google_redirects": google_redirects,
        "google_redirect_rate_pct": redirect_rate_pct,
        "total_chat_messages": total_chat_messages,
        "unique_chat_sessions": unique_sessions,
        "open_negative_reviews": open_negative,
    }