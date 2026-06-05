"use client";

import { useEffect, useRef, useState } from "react";

interface CartItem {
  name: string;
  quantity: number;
  unit: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const GREETING: ChatMessage = {
  role: "assistant",
  content:
    "Hi! I'm Cart Agent. Tell me what you'd like to cook or shop for — a recipe, a week of dinners, a nutrition goal — and I'll build your grocery cart. When you're ready, I'll hand off to Instacart for checkout.",
};

export default function Home() {
  const [sessionId] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `s_${Math.random().toString(36).slice(2)}`,
  );
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    threadRef.current?.scrollTo({
      top: threadRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    setError(null);
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Request failed.");
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply || "(no response)",
        },
      ]);
      setCart(data.cart ?? []);
      setCheckoutUrl(data.checkoutUrl ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <main className="mx-auto flex h-screen max-w-6xl flex-col gap-4 p-4 md:flex-row md:p-6">
      {/* Chat thread */}
      <section className="flex min-h-0 flex-1 flex-col rounded-2xl border border-stone-200 bg-white shadow-sm">
        <header className="border-b border-stone-200 px-5 py-4">
          <h1 className="text-lg font-semibold text-stone-800">Cart Agent</h1>
          <p className="text-sm text-stone-500">
            Build a grocery cart by chatting, then check out on Instacart.
          </p>
        </header>

        <div
          ref={threadRef}
          className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
        >
          {messages.map((m, i) => (
            <div
              key={i}
              className={m.role === "user" ? "text-right" : "text-left"}
            >
              <div
                className={`inline-block max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${
                  m.role === "user"
                    ? "bg-emerald-600 text-white"
                    : "bg-stone-100 text-stone-800"
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-left">
              <div className="inline-block rounded-2xl bg-stone-100 px-4 py-2 text-sm text-stone-500">
                Thinking…
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mx-5 mb-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="border-t border-stone-200 p-3">
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              rows={2}
              placeholder="e.g. Plan 3 vegetarian dinners for two…"
              className="flex-1 resize-none rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
            <button
              onClick={send}
              disabled={loading || !input.trim()}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </div>
        </div>
      </section>

      {/* Live cart panel */}
      <aside className="flex w-full flex-col rounded-2xl border border-stone-200 bg-white shadow-sm md:w-80">
        <header className="border-b border-stone-200 px-5 py-4">
          <h2 className="text-base font-semibold text-stone-800">Your cart</h2>
          <p className="text-sm text-stone-500">
            {cart.length} {cart.length === 1 ? "item" : "items"}
          </p>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.length === 0 ? (
            <p className="text-sm text-stone-400">
              Your cart is empty. Ask the agent to add some groceries.
            </p>
          ) : (
            <ul className="space-y-2">
              {cart.map((item, i) => (
                <li
                  key={i}
                  className="flex items-baseline justify-between rounded-lg bg-stone-50 px-3 py-2 text-sm"
                >
                  <span className="font-medium text-stone-800">
                    {item.name}
                  </span>
                  <span className="text-stone-500">
                    {item.quantity} {item.unit}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-stone-200 p-4">
          <a
            href={checkoutUrl ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!checkoutUrl}
            onClick={(e) => {
              if (!checkoutUrl) e.preventDefault();
            }}
            className={`block w-full rounded-xl px-4 py-3 text-center text-sm font-semibold transition ${
              checkoutUrl
                ? "bg-[#FF7009] text-white hover:bg-[#e5640a]"
                : "cursor-not-allowed bg-stone-200 text-stone-400"
            }`}
          >
            Order on Instacart
          </a>
          {!checkoutUrl && (
            <p className="mt-2 text-center text-xs text-stone-400">
              Ask the agent to finalize your cart to enable checkout.
            </p>
          )}
        </div>
      </aside>
    </main>
  );
}
