import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useRouterState } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import { Sparkles, X, Send, Loader2 } from "lucide-react";
import { askApex } from "@/lib/ask-apex.functions";

type Turn = { role: "user" | "assistant"; content: string };

const STARTERS = [
  "What would Apex actually take off my plate?",
  "How does the AI receptionist handle my calls?",
  "Can Apex replace my scheduling and CRM?",
  "What does getting started look like?",
];

function newSessionId() {
  try {
    const existing = window.sessionStorage.getItem("apex.assistant.session");
    if (existing) return existing;
    const id = crypto.randomUUID();
    window.sessionStorage.setItem("apex.assistant.session", id);
    return id;
  } catch {
    return null;
  }
}

/**
 * Floating assistant that answers questions about Apex in the visitor's own
 * words. Every exchange is logged for the owner to review and refine.
 */
export function AskApex() {
  const ask = useServerFn(askApex);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSessionId(newSessionId());
  }, []);

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [turns, busy, open]);

  // The assistant belongs on the public site, not inside the workspaces.
  const hidden = useMemo(
    () => /^\/(admin|portal|employee|partner|auth|login|reset-password|forgot-password)/.test(pathname ?? "/"),
    [pathname],
  );

  const send = useCallback(
    async (question: string) => {
      const text = question.trim();
      if (!text || busy) return;
      setInput("");
      setError(null);
      const history = turns.slice(-8);
      setTurns((prev) => [...prev, { role: "user", content: text }]);
      setBusy(true);
      try {
        const result = await ask({ data: { question: text, history, pagePath: pathname, sessionId } });
        setTurns((prev) => [...prev, { role: "assistant", content: result.answer }]);
      } catch (e) {
        setError(e instanceof Error ? e.message : "The assistant could not answer that right now.");
      } finally {
        setBusy(false);
      }
    },
    [ask, busy, pathname, sessionId, turns],
  );

  if (hidden) return null;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ask the Apex assistant a question"
          className="group fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full border border-primary/40 bg-[#0b0e15]/90 px-5 py-3 text-sm font-medium text-primary shadow-[0_18px_50px_-18px_rgba(0,0,0,0.9)] backdrop-blur-xl transition-transform hover:-translate-y-0.5"
        >
          <Sparkles className="h-4 w-4" />
          Ask Apex AI
        </button>
      )}

      {open && (
        <div className="fixed bottom-5 right-5 z-50 flex h-[min(78vh,640px)] w-[min(94vw,420px)] flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#080b11]/95 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.95)] backdrop-blur-2xl">
          <header className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-silver-bright">
                <Sparkles className="h-4 w-4 text-primary" /> Apex Assistant
              </div>
              <p className="mt-0.5 text-[11px] text-silver-dim">
                Ask anything about how Apex would run your operation.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close the Apex assistant"
              className="rounded-full p-2 text-silver-dim transition-colors hover:text-silver-bright"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {turns.length === 0 && (
              <div className="space-y-3">
                <p className="text-sm text-silver-dim">
                  I know the whole Apex platform — phones, website, CRM, scheduling, email, invoicing and the
                  automation behind them. Ask in plain language.
                </p>
                <div className="space-y-2">
                  {STARTERS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void send(s)}
                      className="w-full rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 text-left text-xs text-silver-bright transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {turns.map((t, idx) => (
              <div
                key={`${t.role}-${idx}`}
                className={
                  t.role === "user"
                    ? "ml-auto max-w-[85%] rounded-2xl rounded-br-md border border-primary/30 bg-primary/10 px-3.5 py-2.5 text-sm text-silver-bright"
                    : "max-w-[92%] rounded-2xl rounded-bl-md border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-sm text-silver-bright"
                }
              >
                {t.role === "assistant" ? (
                  <div className="prose prose-sm prose-invert max-w-none prose-p:my-2 prose-li:my-0.5 prose-a:text-primary">
                    <ReactMarkdown>{t.content}</ReactMarkdown>
                  </div>
                ) : (
                  t.content
                )}
              </div>
            ))}

            {busy && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-xs text-silver-dim">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> Thinking it through…
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
            className="flex items-end gap-2 border-t border-white/[0.07] px-4 py-3"
          >
            <label className="sr-only" htmlFor="apex-assistant-input">
              Your question for the Apex assistant
            </label>
            <textarea
              id="apex-assistant-input"
              value={input}
              rows={1}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send(input);
                }
              }}
              placeholder="Ask about phones, scheduling, CRM, pricing…"
              className="max-h-28 min-h-[42px] flex-1 resize-none rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="inline-flex h-[42px] items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-black disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
