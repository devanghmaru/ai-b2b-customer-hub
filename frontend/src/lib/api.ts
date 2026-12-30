const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export interface Business {
  id: string;
  name: string;
  slug: string;
  category?: string | null;
  google_review_link?: string | null;
  business_info?: string | null;
  created_at: string;
}

export interface ReviewResponse {
  id: string;
  business_id: string;
  customer_name?: string | null;
  customer_contact?: string | null;
  rating: number;
  feedback_text?: string | null;
  redirected_to_google: boolean;
  sentiment?: string | null;
  issue_tag?: string | null;
  ai_reply_draft?: string | null;
  status: string;
  created_at: string;
  google_review_redirect_url?: string | null;
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `API error: ${res.status}`);
  }

  return res.json();
}

export const getBusinessBySlug = (slug: string) =>
  apiFetch<Business>(`/businesses/${encodeURIComponent(slug)}`);

export const submitReview = (payload: {
  business_id: string;
  customer_name?: string;
  customer_contact?: string;
  rating: number;
  feedback_text?: string;
}) =>
  apiFetch<ReviewResponse>("/reviews", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  export interface NegativeReviewItem {
  id: string;
  customer_name?: string | null;
  rating: number;
  feedback_text?: string | null;
  issue_tag?: string | null;
  ai_reply_draft?: string | null;
  status: string;
  created_at: string;
}

export interface AnalyticsResponse {
  business_id: string;
  total_reviews: number;
  average_rating: number;
  sentiment_counts: Record<string, number>;
  issue_tag_counts: Record<string, number>;
  google_redirects: number;
  google_redirect_rate_pct: number;
  total_chat_messages: number;
  unique_chat_sessions: number;
  open_negative_reviews: NegativeReviewItem[];
}

export interface ChatLogItem {
  id: string;
  business_id: string;
  session_id: string;
  sender: "customer" | "ai";
  message: string;
  created_at: string;
}

export interface ChatTurnResponse {
  session_id: string;
  reply: string;
  customer_log: ChatLogItem;
  ai_log: ChatLogItem;
}

export const getAnalytics = (businessId: string) =>
  apiFetch<AnalyticsResponse>(`/analytics/${encodeURIComponent(businessId)}`);

export const getReviewsByBusiness = (businessId: string) =>
  apiFetch<ReviewResponse[]>(`/reviews/${encodeURIComponent(businessId)}`);

export const getChatHistory = (businessId: string, sessionId: string) =>
  apiFetch<ChatLogItem[]>(
    `/chat/${encodeURIComponent(businessId)}/${encodeURIComponent(sessionId)}`
  );

export const sendChatMessage = (payload: {
  business_id: string;
  session_id: string;
  message: string;
}) =>
  apiFetch<ChatTurnResponse>("/chat", {
    method: "POST",
    body: JSON.stringify(payload),
  });