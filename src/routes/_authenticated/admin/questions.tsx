import { createFileRoute, redirect } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Crown, Loader2, MessageSquare, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { shortDate } from "@/lib/owner-console";

export const Route = createFileRoute("/_authenticated/admin/questions")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Website AI Questions — Apex Owner Console" },
      { name: "description", content: "Review every question visitors asked the Apex website assistant and tune the answers." },
      { property: "og:title", content: "Website AI Questions — Apex Owner Console" },
      { property: "og:description", content: "Review every question visitors asked the Apex website assistant." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: QuestionsPage,
});

type QuestionRow = {
  id: string;
  question: string;
  answer: string | null;
  page_path: string | null;
  session_id: string | null;
  status: string;
  owner_notes: string | null;
  created_at: string;
};

const STATUSES = [
  { value: "new", label: "New" },
  { value: "reviewed", label: "Reviewed" },
  { value: "needs_answer", label: "Needs a better answer" },
  { value: "lead", label: "Real lead" },
  { value: "archived", label: "Archived" },
];

function QuestionsPage() {
  const [rows, setRows] = useState<QuestionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [msg, setMsg] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data, error } = await (supabase.from("site_ai_questions") as any)
      .select("id, question, answer, page_path, session_id, status, owner_notes, created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) setMsg(error.message);
    setRows((data ?? []) as QuestionRow[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const patch = async (id: string, changes: Partial<QuestionRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...changes } : r)));
    const { error } = await (supabase.from("site_ai_questions") as any).update(changes).eq("id", id);
    if (error) setMsg(error.message);
  };

  const remove = async (id: string) => {
    const { error } = await (supabase.from("site_ai_questions") as any).delete().eq("id", id);
    if (error) {
      setMsg(error.message);
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const filtered = useMemo(
    () => (statusFilter === "all" ? rows : rows.filter((r) => r.status === statusFilter)),
    [rows, statusFilter],
  );

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Crown className="h-3.5 w-3.5 text-primary" /> Owner only
        </div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Website AI Questions</h1>
        <p className="max-w-2xl text-sm text-silver-dim">
          Every question a visitor asked the Apex assistant, with the answer it gave. Flag anything the assistant
          should say differently and note how you'd rather it be phrased.
        </p>
      </header>

      {msg && <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{msg}</div>}

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter questions by state"
          className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-silver-bright focus:border-primary/40 focus:outline-none"
        >
          <option value="all" className="bg-[#0d1016]">All questions</option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value} className="bg-[#0d1016]">
              {s.label}
            </option>
          ))}
        </select>
        <span className="text-xs text-silver-dim">{filtered.length} shown</span>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-silver-dim">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading questions…
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl surface-card p-8 text-center text-sm text-silver-dim">
          <MessageSquare className="mx-auto mb-3 h-6 w-6 text-primary" />
          No questions yet. They appear here the moment a visitor uses the “Ask Apex AI” button.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <article key={r.id} className="rounded-2xl surface-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-[240px] flex-1">
                  <p className="text-sm font-medium text-silver-bright">{r.question}</p>
                  <p className="mt-1 text-[11px] text-silver-dim">
                    {shortDate(r.created_at)} · {r.page_path ?? "unknown page"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={r.status}
                    onChange={(e) => void patch(r.id, { status: e.target.value })}
                    aria-label={`State for question: ${r.question.slice(0, 40)}`}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-silver-bright focus:border-primary/40 focus:outline-none"
                  >
                    {STATUSES.map((s) => (
                      <option key={s.value} value={s.value} className="bg-[#0d1016]">
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void remove(r.id)}
                    aria-label="Remove this question"
                    className="rounded-full p-2 text-silver-dim transition-colors hover:text-red-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {r.answer && (
                <p className="mt-3 whitespace-pre-wrap rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-xs text-silver-dim">
                  {r.answer}
                </p>
              )}
              <textarea
                value={r.owner_notes ?? ""}
                onChange={(e) => setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, owner_notes: e.target.value } : x)))}
                onBlur={(e) => void patch(r.id, { owner_notes: e.target.value || null })}
                rows={2}
                placeholder="How should Apex answer this instead?"
                aria-label="Your note on this answer"
                className="mt-3 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none"
              />
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
