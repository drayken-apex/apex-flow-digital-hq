import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useRouterState } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import { Sparkles, X, Send, Loader2, MapPin, UserCog, ArrowRight, Check } from "lucide-react";
import { askApex, askApexPrimer } from "@/lib/ask-apex.functions";
import { apexAiChat } from "@/lib/apex-ai.functions";
import { supabase } from "@/integrations/supabase/client";
import { YuiPresence } from "@/components/site/YuiPresence";

import type { AskApexPrimer } from "@/lib/ask-apex.server";
import {
  hasVisitorDetails,
  readVisitorDetails,
  saveVisitorDetails,
  subscribeVisitorDetails,
  type VisitorDetails,
} from "@/lib/visitor-context";

type Turn = { role: "user" | "assistant"; content: string };

const DEFAULT_PRIMER: AskApexPrimer = {
  intro:
    "I know the whole Apex platform — phones, website, CRM, scheduling, email, invoicing and the automation behind them.",
  questions: [
    "What would Apex actually take off my plate?",
    "How does the AI receptionist handle my calls?",
    "Can Apex replace my scheduling and CRM?",
    "What does getting started look like?",
  ],
  nextSteps: [],
};

/** Starters for when Yui is riding along inside a workspace console. */
const WORKSPACE_PRIMER: AskApexPrimer = {
  intro:
    "I'm on the bridge with you. I can read this console, explain what's moving, and tell you the next action worth taking.",
  questions: [
    "What needs my attention right now?",
    "Summarise what's on this screen.",
    "Which prospects are closest to saying yes?",
    "What should I do next to bring in revenue?",
  ],
  nextSteps: [],
};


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

/** Pulls the offering slug out of the current URL, when the page is about one. */
function serviceSlugFromPath(pathname: string, search: string): string | null {
  const capability = /^\/capabilities\/([a-z0-9-]+)/.exec(pathname);
  if (capability?.[1]) return capability[1];
  const service = /^\/(?:services|solutions|modules)\/([a-z0-9-]+)/.exec(pathname);
  if (service?.[1]) return service[1];
  try {
    const params = new URLSearchParams(search);
    const q = params.get("service") ?? params.get("capability") ?? params.get("focus");
    if (q && /^[a-z0-9-]{2,60}$/.test(q)) return q;
  } catch {
    // ignore
  }
  return null;
}

/** Reads what the visitor is actually looking at right now. */
function readPageContext() {
  if (typeof document === "undefined") return { pageTitle: null, pageHeading: null };
  const heading =
    document.querySelector("h1")?.textContent?.trim() ||
    document.querySelector("h2")?.textContent?.trim() ||
    null;
  return {
    pageTitle: document.title?.trim() || null,
    pageHeading: heading ? heading.slice(0, 240) : null,
  };
}

/**
 * Floating assistant that answers questions about Apex in the visitor's own
 * words. It pre-fills the page being read, the offering in focus, and anything
 * the prospect already told us so both the starter questions and the answers
 * are personal. Every exchange is logged for the owner to review.
 */
export function AskApex() {
  const ask = useServerFn(askApex);
  const primeFn = useServerFn(askApexPrimer);
  const askSignedIn = useServerFn(apexAiChat);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [visitor, setVisitor] = useState<VisitorDetails>({});
  const [showProfile, setShowProfile] = useState(false);
  const [primer, setPrimer] = useState<AskApexPrimer>(DEFAULT_PRIMER);
  const [priming, setPriming] = useState(false);
  // Fresh questions generated from the latest answer.
  const [followUps, setFollowUps] = useState<string[]>([]);
  const scroller = useRef<HTMLDivElement | null>(null);
  const primedKey = useRef<string | null>(null);
  // When someone is signed in we keep the thread in their account so the
  // assistant remembers earlier conversations instead of starting cold.
  const [signedIn, setSignedIn] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);

  useEffect(() => {
    setSessionId(newSessionId());
    setVisitor(readVisitorDetails());
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setSignedIn(!!session);
      if (!session) setConversationId(null);
    });
    const unsubscribe = subscribeVisitorDetails(setVisitor);
    return () => {
      sub.subscription.unsubscribe();
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [turns, busy, open]);

  const serviceSlug = useMemo(
    () => serviceSlugFromPath(pathname ?? "/", searchStr ?? ""),
    [pathname, searchStr],
  );

  const context = useCallback(() => {
    const page = readPageContext();
    return {
      pagePath: pathname ?? null,
      pageTitle: page.pageTitle,
      pageHeading: page.pageHeading,
      serviceSlug,
      visitor,
      sessionId,
    };
  }, [pathname, serviceSlug, sessionId, visitor]);

  // Yui rides along everywhere inside the product — only the auth screens are
  // kept clear so nothing floats over sign-in.
  const hidden = useMemo(
    () => /^\/(auth|login|reset-password|forgot-password|apex-ai)/.test(pathname ?? "/"),
    [pathname],
  );

  /** Inside a workspace she behaves like an operations copilot, not a sales guide. */
  const workspace = useMemo(
    () => /^\/(admin|portal|employee|partner|welcome)/.test(pathname ?? "/"),
    [pathname],
  );


  // Personalised opener: refreshed whenever the page, offering, or the
  // prospect's own details change while the panel is open.
  useEffect(() => {
    if (!open || hidden) return;
    // In the consoles she opens as a copilot; no sales primer needed.
    if (workspace) {
      setPrimer(WORKSPACE_PRIMER);
      setPriming(false);
      return;
    }
    const key = `${pathname}|${serviceSlug ?? ""}|${visitor.organization ?? ""}|${visitor.orgType ?? ""}|${visitor.goal ?? ""}`;
    if (primedKey.current === key) return;
    primedKey.current = key;
    let cancelled = false;
    setPriming(true);

    void (async () => {
      try {
        const result = await primeFn({ data: context() });
        if (!cancelled) setPrimer(result.primer);
      } catch {
        if (!cancelled) setPrimer(workspace ? WORKSPACE_PRIMER : DEFAULT_PRIMER);
      } finally {
        if (!cancelled) setPriming(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, hidden, pathname, serviceSlug, visitor.organization, visitor.orgType, visitor.goal]);

  const send = useCallback(
    async (question: string) => {
      const text = question.trim();
      if (!text || busy) return;
      setInput("");
      setError(null);
      setFollowUps([]);
      const history = turns.slice(-8);
      setTurns((prev) => [...prev, { role: "user", content: text }]);
      setBusy(true);
      try {
        if (signedIn) {
          const ctx = context();
          const result = await askSignedIn({
            data: {
              question: text,
              conversationId,
              mode: "assistant" as const,
              pagePath: ctx.pagePath,
              pageTitle: ctx.pageTitle,
              pageHeading: ctx.pageHeading,
              serviceSlug: ctx.serviceSlug,
            },
          });
          setConversationId(result.conversationId);
          setTurns((prev) => [...prev, { role: "assistant", content: result.answer }]);
          setFollowUps((result.followUps as string[]) ?? []);
        } else {
          const result = await ask({ data: { ...context(), question: text, history } });
          setTurns((prev) => [...prev, { role: "assistant", content: result.answer }]);
          setFollowUps(result.followUps ?? []);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "The assistant could not answer that right now.");
      } finally {
        setBusy(false);
      }
    },
    [ask, askSignedIn, busy, context, conversationId, signedIn, turns],
  );

  if (hidden) return null;

  const contextChips = [
    signedIn ? { icon: Sparkles, label: "remembers your past chats" } : null,
    serviceSlug ? { icon: MapPin, label: serviceSlug.replace(/-/g, " ") } : null,
    visitor.organization ? { icon: UserCog, label: visitor.organization } : null,
    visitor.orgType && !visitor.organization ? { icon: UserCog, label: visitor.orgType } : null,
  ].filter(Boolean) as Array<{ icon: typeof MapPin; label: string }>;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={workspace ? "Open Yui, your Apex operations copilot" : "Ask Yui about Apex"}
          className="group fixed bottom-5 right-5 z-50 inline-flex items-center gap-3 rounded-full border border-primary/35 bg-[#080b11]/85 py-2 pl-2 pr-5 text-left shadow-[0_24px_70px_-24px_rgba(0,0,0,0.95)] backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-primary/70"
        >
          <YuiPresence size={40} thinking={busy} />
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold leading-tight text-silver-bright">Yui</span>
            <span className="block text-[10px] uppercase tracking-[0.18em] text-primary/80">
              {workspace ? "Operations copilot" : "Apex Mind"}
            </span>
          </span>
        </button>
      )}

      {open && (
        <div className="fixed bottom-5 right-5 z-50 flex h-[min(78vh,660px)] w-[min(94vw,420px)] flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#080b11]/95 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.95)] backdrop-blur-2xl">
          <header className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
            <div className="flex min-w-0 items-start gap-3">
              <YuiPresence size={38} thinking={busy || priming} />
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-silver-bright">
                  Yui
                  <span className="text-[10px] font-normal uppercase tracking-[0.16em] text-primary/80">
                    {workspace ? "operations copilot" : "apex mind"}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-silver-dim">
                  {busy
                    ? "Thinking it through…"
                    : workspace
                      ? `Watching this console with you${visitor.name ? `, ${visitor.name.split(" ")[0]}` : ""}.`
                      : `Reading this page with you${visitor.name ? `, ${visitor.name.split(" ")[0]}` : ""}.`}
                </p>

              {contextChips.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {contextChips.map((chip) => (
                    <span
                      key={chip.label}
                      className="inline-flex max-w-[150px] items-center gap-1 truncate rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] uppercase tracking-wide text-silver-dim"
                    >
                      <chip.icon className="h-3 w-3 text-primary" />
                      <span className="truncate">{chip.label}</span>
                    </span>
                  ))}
                </div>
              )}
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowProfile((v) => !v)}
                aria-label="Tell the assistant about your operation"
                className="rounded-full p-2 text-silver-dim transition-colors hover:text-primary"
              >
                <UserCog className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close the Apex assistant"
                className="rounded-full p-2 text-silver-dim transition-colors hover:text-silver-bright"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {showProfile && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget as HTMLFormElement);
                saveVisitorDetails({
                  name: String(fd.get("name") ?? ""),
                  organization: String(fd.get("organization") ?? ""),
                  orgType: String(fd.get("orgType") ?? ""),
                  teamSize: String(fd.get("teamSize") ?? ""),
                  goal: String(fd.get("goal") ?? ""),
                });
                setShowProfile(false);
              }}
              className="space-y-2 border-b border-white/[0.07] bg-white/[0.02] px-4 py-3"
            >
              <p className="text-[11px] text-silver-dim">
                Tell me who you are and I'll aim every answer at your operation.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  name="name"
                  defaultValue={visitor.name ?? ""}
                  placeholder="Your name"
                  aria-label="Your name"
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-xs text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none"
                />
                <input
                  name="organization"
                  defaultValue={visitor.organization ?? ""}
                  placeholder="Company"
                  aria-label="Company"
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-xs text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none"
                />
                <input
                  name="orgType"
                  defaultValue={visitor.orgType ?? ""}
                  placeholder="Trade, clinic, church…"
                  aria-label="Type of operation"
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-xs text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none"
                />
                <input
                  name="teamSize"
                  defaultValue={visitor.teamSize ?? ""}
                  placeholder="Team size"
                  aria-label="Team size"
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-xs text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none"
                />
              </div>
              <textarea
                name="goal"
                defaultValue={visitor.goal ?? ""}
                rows={2}
                placeholder="What's eating your time right now?"
                aria-label="What you want fixed"
                className="w-full resize-none rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-xs text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-black"
              >
                <Check className="h-3.5 w-3.5" /> Use this
              </button>
            </form>
          )}

          <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {turns.length === 0 && (
              <div className="space-y-3">
                <p className="text-sm text-silver-dim">
                  {priming ? (workspace ? WORKSPACE_PRIMER.intro : "Reading this page…") : primer.intro}
                </p>
                {!hasVisitorDetails(visitor) && (
                  <button
                    type="button"
                    onClick={() => setShowProfile(true)}
                    className="inline-flex items-center gap-1.5 text-[11px] text-primary hover:underline"
                  >
                    <UserCog className="h-3.5 w-3.5" /> Tell me about your operation for sharper answers
                  </button>
                )}
                <div className="space-y-2">
                  {(priming ? (workspace ? WORKSPACE_PRIMER : DEFAULT_PRIMER).questions : primer.questions).map((s) => (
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

            {!busy && followUps.length > 0 && (
              <div className="space-y-2">
                <div className="text-[10px] uppercase tracking-[0.18em] text-silver-dim">Ask next</div>
                <div className="space-y-2">
                  {followUps.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void send(q)}
                      className="w-full rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 text-left text-xs text-silver-bright transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}



            {!busy && primer.nextSteps.length > 0 && (
              <div className="space-y-2 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                <div className="text-[10px] uppercase tracking-[0.18em] text-silver-dim">Your next steps</div>
                {primer.nextSteps.map((step) =>
                  step.href ? (
                    <a
                      key={step.label}
                      href={step.href}
                      onClick={() => setOpen(false)}
                      className="flex items-start gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-white/[0.04]"
                    >
                      <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <span className="text-xs text-silver-bright">
                        {step.label}
                        {step.detail && <span className="block text-[11px] text-silver-dim">{step.detail}</span>}
                      </span>
                    </a>
                  ) : (
                    <div key={step.label} className="flex items-start gap-2 px-2 py-1.5">
                      <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <span className="text-xs text-silver-bright">
                        {step.label}
                        {step.detail && <span className="block text-[11px] text-silver-dim">{step.detail}</span>}
                      </span>
                    </div>
                  ),
                )}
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
