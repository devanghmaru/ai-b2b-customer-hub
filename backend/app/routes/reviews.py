from uuid import UUID
from fastapi import APIRouter, HTTPException, status
from app.database import get_supabase_client
from app.schemas.review import ReviewCreate, ReviewResponse
from app.services.ai_service import analyze_review

router = APIRouter(prefix="/reviews", tags=["Reviews"])


@router.post("", response_model=ReviewResponse, status_code=status.HTTP_201_CREATED)
def create_review(payload: ReviewCreate):
    supabase = get_supabase_client()

    # 1. Verify business exists
    biz_res = (
        supabase.table("businesses")
        .select("id, name, google_review_link")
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

    # 2. Run AI analysis
    analysis = analyze_review(
        business_name=business["name"],
        rating=payload.rating,
        feedback_text=payload.feedback_text,
    )

    # 3. Smart review funnel routing (4-5 stars -> Google redirect eligible)
    redirect_url = business.get("google_review_link")
    redirected_to_google = bool(payload.rating >= 4 and redirect_url)

    record = {
        "business_id": str(payload.business_id),
        "customer_name": payload.customer_name,
        "customer_contact": payload.customer_contact,
        "rating": payload.rating,
        "feedback_text": payload.feedback_text,
        "redirected_to_google": redirected_to_google,
        "sentiment": analysis.sentiment,
        "issue_tag": analysis.issue_tag,
        "ai_reply_draft": analysis.ai_reply_draft,
        "status": "open",
    }

    result = supabase.table("reviews").insert(record).execute()
    if not result.data:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save review.",
        )

    saved = result.data[0]
    saved["google_review_redirect_url"] = redirect_url if redirected_to_google else None
    return saved


@router.get("/{business_id}", response_model=list[ReviewResponse])
def list_reviews_for_business(business_id: UUID):
    supabase = get_supabase_client()
    result = (
        supabase.table("reviews")
        .select("*")
        .eq("business_id", str(business_id))
        .order("created_at", desc=True)
        .execute()
    )
    return result.data or []