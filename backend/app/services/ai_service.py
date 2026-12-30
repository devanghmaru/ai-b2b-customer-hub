import json
from typing import Literal
from google import genai
from pydantic import BaseModel
from app.config import settings


class ReviewAnalysis(BaseModel):
    sentiment: Literal["positive", "neutral", "negative"]
    issue_tag: str
    ai_reply_draft: str


def _get_gemini_client() -> genai.Client:
    return genai.Client(api_key=settings.gemini_api_key)


def analyze_review(
    business_name: str,
    rating: int,
    feedback_text: str | None,
) -> ReviewAnalysis:
    client = _get_gemini_client()
    feedback = (feedback_text or "").strip() or "No written comment provided."

    prompt = f"""
You are a customer operations assistant for "{business_name}".
Analyze this customer review and return strictly valid JSON with keys:
- "sentiment": one of "positive", "neutral", "negative"
- "issue_tag": short 1-2 word tag (e.g. "service", "quality", "wait_time", "pricing", "praise", "other")
- "ai_reply_draft": polite, concise reply draft from the business owner (2-3 sentences).

Rating: {rating}/5
Feedback: {feedback}
""".strip()

    response = client.models.generate_content(
        model=settings.gemini_model,
        contents=prompt,
        config={"response_mime_type": "application/json"},
    )

    try:
        data = json.loads(response.text or "{}")
        return ReviewAnalysis(
            sentiment=data.get(
                "sentiment",
                "neutral" if rating == 3 else ("positive" if rating >= 4 else "negative"),
            ),
            issue_tag=str(data.get("issue_tag", "other")),
            ai_reply_draft=str(
                data.get(
                    "ai_reply_draft",
                    "Thank you for your feedback. Our team will review this.",
                )
            ),
        )
    except Exception:
        fallback_sentiment = (
            "positive" if rating >= 4 else ("neutral" if rating == 3 else "negative")
        )
        return ReviewAnalysis(
            sentiment=fallback_sentiment,
            issue_tag="other",
            ai_reply_draft="Thank you for sharing your feedback with us.",
        )


def generate_chat_reply(
    business_name: str,
    business_info: str | None,
    user_message: str,
) -> str:
    client = _get_gemini_client()
    context = (business_info or "").strip() or "No extra business details provided."

    prompt = f"""
You are the 24/7 AI support assistant for "{business_name}".
Use ONLY the business context below to answer clearly and concisely. If something is not in the context, say you will pass it to the owner.

Business Context:
{context}

Customer Question:
{user_message}
""".strip()

    response = client.models.generate_content(
        model=settings.gemini_model,
        contents=prompt,
    )
    return (response.text or "").strip() or (
        "Thank you for reaching out. Our team will reply shortly."
    )