from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import get_supabase_client
from app.routes.businesses import router as businesses_router
from app.routes.reviews import router as reviews_router
from app.routes.chat import router as chat_router
from app.routes.analytics import router as analytics_router

app = FastAPI(
    title="AI-Driven B2B Customer Operations & Review SaaS",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(businesses_router)
app.include_router(reviews_router)
app.include_router(chat_router)
app.include_router(analytics_router)

@app.get("/health")
def health_check():
    try:
        supabase = get_supabase_client()
        supabase.table("businesses").select("id").limit(1).execute()
        return {"status": "ok", "database": "connected"}
    except Exception as exc:
        return {"status": "degraded", "database": "error", "detail": str(exc)}