"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  Business,
  ChatLogItem,
  getBusinessBySlug,
  getChatHistory,
  sendChatMessage,
} from "@/lib/api";

export default function PublicChatPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || "";

  const [business, setBusiness] = useState<Business | null>(null);
  const [sessionId, setSessionId] = useState("sess-web-001");
  const [messages, setMessages] = useState<ChatLogItem[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    const storageKey = `chat_session_${slug}`;
    let sid = localStorage.getItem(storageKey);
    if (!sid) {
      sid = `sess-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(storageKey, sid);
    }
    setSessionId(sid);

    let active = true;
    setLoading(true);
    setError(null);

    getBusinessBySlug(slug)
      .then(async (biz) => {
        if (!active) return;
        setBusiness(biz);
        const history = await getChatHistory(biz.id, sid!);
        if (active) setMessages(history);
      })
      .catch(() => {
        if (active) setError("Could not load business chat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!business || !input.trim() || sending) return;

    const text = input.trim();
    setInput("");
    setSending(true);
    setError(null);

    try {
      const turn = await sendChatMessage({
        business_id: business.id,
        session_id: sessionId,
        message: text,
      });
      setMessages((prev) => [...prev, turn.customer_log, turn.ai_log]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-xl w-full rounded-2xl border border-slate-800 bg-slate-900 flex flex-col h-[82vh] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h1 className="font-bold text-lg">
              {business ? `${business.name} — 24/7 Support` : "24/7 Support"}
            </h1>
            <p className="text-xs text-slate-400">Session: {sessionId}</p>
          </div>
          <Link
            href={`/r/${slug}`}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 transition"
          >
            Back to Review
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {loading ? (
            <p className="text-sm text-slate-400">Loading chat history...</p>
          ) : messages.length === 0 ? (
            <p className="text-sm text-slate-400">
              Ask about timings, menu, pricing, or bookings.
            </p>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${
                  m.sender === "customer"
                    ? "ml-auto bg-amber-400 text-slate-950 font-medium"
                    : "bg-slate-800 text-slate-100"
                }`}
              >
                {m.message}
              </div>
            ))
          )}
          {sending && (
            <div className="bg-slate-800/70 text-slate-400 rounded-2xl px-4 py-2.5 text-sm w-fit">
              Thinking...
            </div>
          )}
        </div>

        {error && (
          <p className="px-5 py-2 text-xs text-rose-400 bg-rose-950/50">
            {error}
          </p>
        )}

        <form
          onSubmit={handleSend}
          className="p-4 border-t border-slate-800 flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your question..."
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={sending}
            className="rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-semibold px-4 py-2.5 text-sm transition"
          >
            Send
          </button>
        </form>
      </div>
    </main>
  );
}