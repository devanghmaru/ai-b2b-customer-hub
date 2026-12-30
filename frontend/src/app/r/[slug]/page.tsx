"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  Business,
  getBusinessBySlug,
  ReviewResponse,
  submitReview,
} from "@/lib/api";

export default function PublicReviewPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || "";

  const [business, setBusiness] = useState<Business | null>(null);
  const [loadingBiz, setLoadingBiz] = useState(true);
  const [bizError, setBizError] = useState<string | null>(null);

  const [rating, setRating] = useState<number>(5);
  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [feedbackText, setFeedbackText] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<ReviewResponse | null>(null);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoadingBiz(true);
    setBizError(null);

    getBusinessBySlug(slug)
      .then((data) => {
        if (active) setBusiness(data);
      })
      .catch(() => {
        if (active) setBizError("Business not found for this QR/link.");
      })
      .finally(() => {
        if (active) setLoadingBiz(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!business) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await submitReview({
        business_id: business.id,
        customer_name: customerName.trim() || undefined,
        customer_contact: customerContact.trim() || undefined,
        rating,
        feedback_text: feedbackText.trim() || undefined,
      });
      setResult(res);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not submit review."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingBiz) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <p className="text-sm text-slate-300">Loading business...</p>
      </main>
    );
  }

  if (bizError || !business) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center space-y-3">
          <h1 className="text-xl font-semibold">Link Unavailable</h1>
          <p className="text-sm text-slate-400">
            {bizError || "Business not found."}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-lg w-full rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            {business.category && (
              <span className="inline-block text-xs uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 mb-2">
                {business.category}
              </span>
            )}
            <h1 className="text-2xl font-bold">{business.name}</h1>
            <p className="text-sm text-slate-400 mt-1">
              Share your experience — it takes less than 30 seconds.
            </p>
          </div>
          <Link
            href={`/r/${business.slug}/chat`}
            className="shrink-0 text-xs font-medium px-3 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 transition"
          >
            24/7 Chat
          </Link>
        </div>

        {result ? (
          <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/70 p-5">
            {result.redirected_to_google && result.google_review_redirect_url ? (
              <>
                <h2 className="text-lg font-semibold text-emerald-400">
                  Thank you for the {result.rating}-star love!
                </h2>
                <p className="text-sm text-slate-300">
                  Would you mind posting this on Google to help others discover{" "}
                  {business.name}?
                </p>
                <a
                  href={result.google_review_redirect_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-3 px-4 transition"
                >
                  Continue to Google Review
                </a>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold text-amber-300">
                  We hear you — thank you for the feedback.
                </h2>
                <p className="text-sm text-slate-300">
                  Your response was routed directly to the {business.name}{" "}
                  management team so we can make this right.
                </p>
              </>
            )}

            <div className="flex flex-wrap gap-2 text-xs text-slate-400 pt-1">
              {result.sentiment && (
                <span className="px-2.5 py-1 rounded-md bg-slate-800">
                  Sentiment: {result.sentiment}
                </span>
              )}
              {result.issue_tag && (
                <span className="px-2.5 py-1 rounded-md bg-slate-800">
                  Tag: {result.issue_tag}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setResult(null);
                setFeedbackText("");
              }}
              className="text-xs text-slate-400 hover:text-slate-200 underline"
            >
              Submit another response
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                How would you rate us?
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = rating === star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`py-3 rounded-xl border text-sm font-semibold transition ${
                        active
                          ? "border-amber-400 bg-amber-400 text-slate-950"
                          : "border-slate-700 bg-slate-800/60 text-slate-200 hover:border-slate-500"
                      }`}
                    >
                      {star} ★
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Your Name (optional)
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Riya"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Email / Phone (optional)
                </label>
                <input
                  type="text"
                  value={customerContact}
                  onChange={(e) => setCustomerContact(e.target.value)}
                  placeholder="riya@example.com"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Feedback
              </label>
              <textarea
                rows={4}
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Tell us about the service, food, or wait time..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            {submitError && (
              <p className="text-xs text-rose-400 bg-rose-950/50 border border-rose-800 rounded-lg p-3">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-semibold py-3 px-4 transition"
            >
              {submitting ? "Analyzing & Submitting..." : "Submit Feedback"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}