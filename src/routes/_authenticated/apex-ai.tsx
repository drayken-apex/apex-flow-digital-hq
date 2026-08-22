import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  Bot,
  Code2,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wrench,
  User,
} from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import {
  apexAiChat,
  deleteApexConversation,
  listApexConversations,
  loadApexConversation,
} from "@/lib/apex-ai.functions";

export const Route = createFileRoute("/_authenticated/apex-ai")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Apex AI — your workspace assistant" },
      {
        name: "description",
        content:
          "Apex AI remembers your past conversations and, for authorized accounts, writes and reviews code for the Apex platform.",
      },
      { property: "og:title", content: "Apex AI — your workspace assistant" },
      {
        property: "og:description",
        content: "A signed-in assistant with memory, plus builder mode for authorized accounts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ApexAiPage,
});

type Conversation = {
  id: string;
  mode: string;
  title: string;
  summary: string | null;
  last_message_at: string;
};

type Activity = {
  name: string;
  label: string;
  mutates: boolean;
  ok: boolean;
  args: string;
  detail: string;
};

type Turn = {
  role: "user" | "assistant";
  content: string;
  activity?: Activity[];
  followUps?: string[];
};

const field =
  "w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/40 focus:outline-none";
const btn =
  "inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-silver-bright transition hover:border-primary/40 hover:text-primary disabled:opacity-50";

function ApexAiPage() {
  const listThreads = useServerFn(listApexConversations);
  const openThread = useServerFn(loadApexConversation);
  const forgetThread = useServerFn(deleteApexConversation);
  const ask = useServerFn(apexAiChat);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [canBuild, setCanBuild] = useState(false);
  const [canAct, setCanAct] = useState(false);
  const [allowActions, setAllowActions] = useState(false);
  const [mode, setMode] = useState<"assistant" | "builder">("assistant");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Which engine answered and whether it committed anything to long-term memory.
  const [mind, setMind] = useState<{
    runtime: string | null;
    model: string | null;
    isLocal: boolean;
    remembered: number;
  } | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await listThreads({});
      setConversations(res.conversations as Conversation[]);
      setCanBuild(res.canBuild);
      if (!res.canBuild) setMode("assistant");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [listThreads]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, busy]);

  const openConversation = async (id: string) => {
    setActiveId(id);
    setError(null);
    try {
      const res = await openThread({ data: { conversationId: id } });
      setTurns(
        (res.messages as Array<{ role: string; content: string }>).map((m) => ({
          role: m.role === "assistant" ? "assistant" : "user",
          content: m.content,
        })),
      );
      const thread = conversations.find((c) => c.id === id);
      if (thread?.mode === "builder" && canBuild) setMode("builder");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const startNew = () => {
    setActiveId(null);
    setTurns([]);
    setError(null);
  };

  const remove = async (id: string) => {
    try {
      await forgetThread({ data: { conversationId: id } });
      if (activeId === id) startNew();
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const send = async (override?: string) => {
    const question = (override ?? draft).trim();
    if (!question || busy) return;
    if (!override) setDraft("");
    setError(null);
    setTurns((prev) => [...prev, { role: "user", content: question }]);
    setBusy(true);
    try {
      const res = await ask({
        data: {
          question,
          conversationId: activeId,
          mode,
          pagePath: window.location.pathname,
          pageTitle: document.title,
          pageHeading: null,
          serviceSlug: null,
          allowActions,
        },
      });
      setActiveId(res.conversationId);
      setCanAct(res.canAct);
      setMind({
        runtime: res.runtime?.label ?? null,
        model: res.runtime?.model ?? null,
        isLocal: res.runtime?.isLocal ?? false,
        remembered: res.memoriesWritten ?? 0,
      });
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.answer,
          activity: res.activity as Activity[],
          followUps: (res.followUps as string[]) ?? [],
        },
      ]);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  // Only the newest answer offers next questions, so the thread stays readable.
  const lastFollowUps: string[] =
    [...turns].reverse().find((t) => t.role === "assistant")?.followUps ?? [];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-[0.22em] text-silver-dim">Apex AI</p>
        <h1 className="text-2xl text-silver-bright md:text-3xl">
          Your assistant, with memory of every conversation
        </h1>
        <p className="max-w-2xl text-sm text-silver-dim">
          Everything you discuss here is remembered against your account, and Apex AI reads your live
          pipeline, prospects, projects, invoices and revenue directly before it answers — no guessed
          numbers.{" "}
          {canAct
            ? "Switch on Let Apex act and it can also move leads, set demand requests, log calls, add initiatives and draft site updates for approval."
            : ""}
          {canBuild
            ? " Builder mode is unlocked on your account — it can reason about and write Apex platform code."
            : " Builder mode is limited to accounts the owner authorizes."}
        </p>
        {mind ? (
          <p className="text-[11px] uppercase tracking-[0.18em] text-silver-dim">
            {mind.isLocal ? "Local core" : "Hosted core"} · {mind.runtime ?? "—"} · {mind.model ?? "—"}
            {mind.remembered > 0
              ? ` · ${mind.remembered} new memor${mind.remembered === 1 ? "y" : "ies"} kept`
              : ""}
          </p>
        ) : null}
      </header>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="space-y-3">
          <button type="button" onClick={startNew} className={`${btn} w-full justify-center`}>
            <Plus className="h-4 w-4" /> New conversation
          </button>
          <div className="space-y-2">
            {conversations.length === 0 && (
              <p className="text-xs text-silver-dim">No saved conversations yet.</p>
            )}
            {conversations.map((c) => (
              <div
                key={c.id}
                className={`lux-plate group rounded-2xl p-3 transition ${
                  activeId === c.id ? "border-primary/40" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => void openConversation(c.id)}
                  className="w-full text-left"
                >
                  <span className="flex items-center gap-2 text-sm text-silver-bright">
                    {c.mode === "builder" ? (
                      <Code2 className="h-3.5 w-3.5 text-primary" />
                    ) : (
                      <MessageSquare className="h-3.5 w-3.5 text-primary" />
                    )}
                    <span className="truncate">{c.title}</span>
                  </span>
                  {c.summary && (
                    <span className="mt-1 block line-clamp-2 text-[11px] text-silver-dim">
                      {c.summary}
                    </span>
                  )}
                </button>
                <div className="mt-2 flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-silver-dim">
                  <span>{new Date(c.last_message_at).toLocaleDateString()}</span>
                  <button
                    type="button"
                    aria-label={`Delete conversation ${c.title}`}
                    onClick={() => void remove(c.id)}
                    className="opacity-0 transition group-hover:opacity-100 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </aside>

        <section className="lux-panel flex min-h-[60vh] flex-col rounded-3xl p-4 md:p-6">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMode("assistant")}
              className={`${btn} ${mode === "assistant" ? "border-primary/50 text-primary" : ""}`}
            >
              <Sparkles className="h-4 w-4" /> Assistant
            </button>
            <button
              type="button"
              onClick={() => canBuild && setMode("builder")}
              disabled={!canBuild}
              title={canBuild ? "Coding and engineering mode" : "Ask the owner to authorize your account"}
              className={`${btn} ${mode === "builder" ? "border-primary/50 text-primary" : ""}`}
            >
              <Code2 className="h-4 w-4" /> Builder
            </button>
            <button
              type="button"
              onClick={() => setAllowActions((v) => !v)}
              title={
                canAct
                  ? "Let Apex AI change records for you (leads, demand requests, calls, initiatives, update drafts)"
                  : "Owner accounts only"
              }
              className={`${btn} ${allowActions ? "border-emerald-400/50 text-emerald-200" : ""}`}
            >
              <ShieldCheck className="h-4 w-4" /> {allowActions ? "Acting" : "Let Apex act"}
            </button>
            <span className="ml-auto text-[11px] uppercase tracking-[0.14em] text-silver-dim">
              {mode === "builder" ? "engineering partner" : "operations assistant"}
            </span>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto pr-1">
            {turns.length === 0 && (
              <p className="text-sm text-silver-dim">
                {mode === "builder"
                  ? "Ask for a migration, a component, a review of a route, or a fix — you'll get runnable code with the file paths."
                  : "Ask about your workspace, your customers, or what to do next. I'll remember it."}
              </p>
            )}
            {turns.map((t, i) => (
              <article
                key={i}
                className={`flex gap-3 ${t.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {t.role === "assistant" && <Bot className="mt-1 h-4 w-4 shrink-0 text-primary" />}
                <div
                  className={`max-w-[46rem] rounded-2xl px-4 py-3 text-sm ${
                    t.role === "user"
                      ? "border border-primary/30 bg-primary/10 text-silver-bright"
                      : "lux-plate text-silver-bright"
                  }`}
                >
                  <div className="prose prose-invert prose-sm max-w-none prose-pre:overflow-x-auto prose-pre:rounded-xl prose-pre:bg-black/50">
                    <ReactMarkdown>{t.content}</ReactMarkdown>
                  </div>
                  {!!t.activity?.length && (
                    <details className="mt-3 rounded-xl border border-white/10 bg-black/30 px-3 py-2">
                      <summary className="cursor-pointer text-[11px] uppercase tracking-[0.14em] text-silver-dim">
                        {t.activity.length} live action{t.activity.length === 1 ? "" : "s"} taken
                      </summary>
                      <ul className="mt-2 space-y-1.5">
                        {t.activity.map((a, k) => (
                          <li key={k} className="flex items-start gap-2 text-[11px]">
                            {a.mutates ? (
                              <ShieldCheck
                                className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${a.ok ? "text-emerald-300" : "text-rose-300"}`}
                              />
                            ) : (
                              <Wrench
                                className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${a.ok ? "text-primary" : "text-rose-300"}`}
                              />
                            )}
                            <span className="text-silver-dim">
                              <span className="text-silver-bright">{a.label}</span>
                              {a.args && a.args !== "{}" ? ` ${a.args}` : ""} — {a.detail}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
                {t.role === "user" && <User className="mt-1 h-4 w-4 shrink-0 text-silver-dim" />}
              </article>
            ))}
            {busy && (
              <p className="flex items-center gap-2 text-sm text-silver-dim">
                <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
              </p>
            )}
            {!busy && !!lastFollowUps.length && (
              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-[0.18em] text-silver-dim">Ask next</p>
                <div className="flex flex-wrap gap-2">
                  {lastFollowUps.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void send(q)}
                      className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-left text-xs text-silver-bright transition hover:border-primary/40 hover:text-primary"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {error && <p className="mt-3 text-sm text-rose-300">{error}</p>}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
            className="mt-4 flex items-end gap-2"
          >
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              rows={2}
              placeholder={mode === "builder" ? "Describe what to build or fix…" : "Ask Apex AI…"}
              aria-label="Message Apex AI"
              className={field}
            />
            <button type="submit" disabled={busy || !draft.trim()} className={btn}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
