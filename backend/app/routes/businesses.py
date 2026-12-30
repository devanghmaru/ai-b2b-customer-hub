from fastapi import APIRouter, HTTPException, status
from app.database import get_supabase_client
from app.schemas.business import BusinessCreate, BusinessResponse

router = APIRouter(prefix="/businesses", tags=["Businesses"])


@router.post("", response_model=BusinessResponse, status_code=status.HTTP_201_CREATED)
def create_business(payload: BusinessCreate):
    supabase = get_supabase_client()

    # Check duplicate slug
    existing = (
        supabase.table("businesses")
        .select("id")
        .eq("slug", payload.slug)
        .limit(1)
        .execute()
    )
    if existing.data:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A business with this slug already exists.",
        )

    result = supabase.table("businesses").insert(payload.model_dump()).execute()
    if not result.data:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create business.",
        )
    return result.data[0]


@router.get("/{slug}", response_model=BusinessResponse)
def get_business_by_slug(slug: str):
    supabase = get_supabase_client()
    result = (
        supabase.table("businesses")
        .select("*")
        .eq("slug", slug)
        .limit(1)
        .execute()
    )
    if not result.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business not found.",
        )
    return result.data[0]