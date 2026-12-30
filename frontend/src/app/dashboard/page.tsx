"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  AnalyticsResponse,
  Business,
  getAnalytics,
  getBusinessBySlug,
  getReviewsByBusiness,
  ReviewResponse,
} from "@/lib/api";

const DEFAULT_SLUG = "royal-cafe";

export default function DashboardPage() {
  const [slugInput, setSlugInput] = useState(DEFAULT_SLUG);
  const [activeSlug, setActiveSlug] = useState(DEFAULT_SLUG);

  const [business, setBusiness] = useState<Business | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadDashboard = useCallback(async (slugToLoad: string) => {
    setLoading(true);
    setError(null);
    try {
      const biz = await getBusinessBySlug(slugToLoad);
      const [stats, revList] = await Promise.all([
        getAnalytics(biz.id),
        getReviewsByBusiness(biz.id),
      ]);
      setBusiness(biz);
      setAnalytics(stats);
      setReviews(revList);
      setActiveSlug(biz.slug);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(DEFAULT_SLUG);
  }, [loadDashboard]);

  function handleSlugSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = slugInput.trim().toLowerCase();
    if (clean) loadDashboard(clean);
  }

  async function copyDraft(id: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <p className="text-xs uppercase tracking-wider text-amber-400">
              Owner Operations Console
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold mt-1">
              {business ? business.name : "Dashboard"}
            </h1>
            {business && (
              <p className="text-xs text-slate-400 mt-1">
                Slug: <span className="text-slate-200">{business.slug}</span> •
                ID: <span className="font-mono">{business.id}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleSlugSubmit} className="flex gap-2">
              <input
                type="text"
                value={slugInput}
                onChange={(e) => setSlugInput(e.target.value)}
                placeholder="business-slug"
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm w-40 focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                className="rounded-xl bg-slate-800 hover:bg-slate-700 px-3.5 py-2 text-sm font-medium transition"
              >
                Load
              </button>
            </form>

            <button
              type="button"
              onClick={() => loadDashboard(activeSlug)}
              className="rounded-xl border border-slate-700 hover:bg-slate-900 px-3.5 py-2 text-sm transition"
            >
              Refresh
            </button>

            <Link
              href={`/r/${activeSlug}`}
              className="rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-3.5 py-2 text-sm font-semibold transition"
            >
              Open Funnel
            </Link>
            <Link
              href={`/r/${activeSlug}/chat`}
              className="rounded-xl border border-amber-400/50 text-amber-300 hover:bg-amber-400/10 px-3.5 py-2 text-sm font-medium transition"
            >
              AI Chat
            </Link>
          </div>
        </div>

        {loading && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
            Loading live analytics...
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-rose-800 bg-rose-950/50 p-5 text-sm text-rose-300">
            {error}
          </div>
        )}

        {!loading && analytics && (
          <>
            {/* KPI Grid */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-xs text-slate-400">Total Reviews</p>
                <p className="text-3xl font-bold mt-2">
                  {analytics.total_reviews}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-xs text-slate-400">Average Rating</p>
                <p className="text-3xl font-bold mt-2 text-amber-400">
                  {analytics.average_rating} ★
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-xs text-slate-400">Google Redirect Rate</p>
                <p className="text-3xl font-bold mt-2 text-emerald-400">
                  {analytics.google_redirect_rate_pct}%
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {analytics.google_redirects} redirects
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-xs text-slate-400">AI Chat Activity</p>
                <p className="text-3xl font-bold mt-2">
                  {analytics.total_chat_messages}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {analytics.unique_chat_sessions} session(s)
                </p>
              </div>
            </section>

            {/* Sentiment + Issue Tags */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-200">
                  Sentiment Breakdown
                </h2>
                <div className="flex flex-wrap gap-2.5 text-sm">
                  <span className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300">
                    Positive: {analytics.sentiment_counts.positive ?? 0}
                  </span>
                  <span className="px-3 py-1.5 rounded-lg bg-slate-700/60 text-slate-200">
                    Neutral: {analytics.sentiment_counts.neutral ?? 0}
                  </span>
                  <span className="px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-300">
                    Negative: {analytics.sentiment_counts.negative ?? 0}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-200">
                  Issue Tags
                </h2>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(analytics.issue_tag_counts).length === 0 ? (
                    <span className="text-xs text-slate-500">No tags yet.</span>
                  ) : (
                    Object.entries(analytics.issue_tag_counts).map(
                      ([tag, count]) => (
                        <span
                          key={tag}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-200"
                        >
                          {tag}: <strong>{count}</strong>
                        </span>
                      )
                    )
                  )}
                </div>
              </div>
            </section>

            {/* Open Negative Reviews Queue */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">
                  Open Negative Reviews Queue
                </h2>
                <span className="text-xs px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300">
                  {analytics.open_negative_reviews.length} open
                </span>
              </div>

              {analytics.open_negative_reviews.length === 0 ? (
                <p className="text-sm text-slate-400">
                  No open negative reviews right now.
                </p>
              ) : (
                <div className="space-y-3">
                  {analytics.open_negative_reviews.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-semibold">
                            {item.customer_name || "Anonymous"}
                          </span>
                          <span className="text-rose-400 font-semibold">
                            {item.rating} ★
                          </span>
                          {item.issue_tag && (
                            <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                              {item.issue_tag}
                            </span>
                          )}
                        </div>
                        <span className="text-xs uppercase text-amber-300">
                          {item.status}
                        </span>
                      </div>

                      {item.feedback_text && (
                        <p className="text-sm text-slate-300">
                          “{item.feedback_text}”
                        </p>
                      )}

                      {item.ai_reply_draft && (
                        <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-slate-400">
                              AI Suggested Reply Draft
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                copyDraft(item.id, item.ai_reply_draft!)
                              }
                              className="text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                            >
                              {copiedId === item.id ? "Copied!" : "Copy Draft"}
                            </button>
                          </div>
                          <p className="text-xs text-slate-200 leading-relaxed">
                            {item.ai_reply_draft}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* All Recent Reviews */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <h2 className="text-lg font-semibold">All Recent Reviews</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2 pr-4">Customer</th>
                      <th className="py-2 pr-4">Rating</th>
                      <th className="py-2 pr-4">Sentiment</th>
                      <th className="py-2 pr-4">Tag</th>
                      <th className="py-2 pr-4">Google</th>
                      <th className="py-2">Feedback</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {reviews.map((rev) => (
                      <tr key={rev.id}>
                        <td className="py-2.5 pr-4">
                          {rev.customer_name || "Anonymous"}
                        </td>
                        <td className="py-2.5 pr-4 text-amber-400 font-medium">
                          {rev.rating} ★
                        </td>
                        <td className="py-2.5 pr-4">{rev.sentiment || "-"}</td>
                        <td className="py-2.5 pr-4">{rev.issue_tag || "-"}</td>
                        <td className="py-2.5 pr-4">
                          {rev.redirected_to_google ? "Yes" : "No"}
                        </td>
                        <td className="py-2.5 text-slate-300 max-w-md truncate">
                          {rev.feedback_text || "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}