import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bot,
  Check,
  Crown,
  ExternalLink,
  Loader2,
  Megaphone,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { SiteUpdate } from "@/lib/site-updates.functions";

export const Route = createFileRoute("/_authenticated/admin/update-approvals")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Update Approvals — Apex Owner Console" },
      {
        name: "description",
        content:
          "Owner review queue for AI-written site updates before anything reaches the live Apex feed.",
      },
      { property: "og:title", content: "Update Approvals — Apex Owner Console" },
      {
        property: "og:description",
        content: "Approve, edit, or reject AI-drafted updates before they publish.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UpdateApprovalsPage,
});

const field =
  "w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/40 focus:outline-none";
const btn =
  "inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-silver-bright transition hover:border-primary/40 hover:text-primary disabled:opacity-50";
const chip =
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] uppercase tracking-[0.12em]";

type Filter = "pending" | "approved" | "rejected" | "all";

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: "pending", label: "Waiting on you" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "Everything AI wrote" },
];

function reviewChip(status: string) {
  if (status === "approved") return "border-emerald-400/40 bg-emerald-400/10 text-emerald-200";
  if (status === "rejected") return "border-rose-400/40 bg-rose-400/10 text-rose-200";
  return "border-amber-400/40 bg-amber-400/10 text-amber-200";
}

function UpdateApprovalsPage() {
  const [rows, setRows] = useState<SiteUpdate[]>([]);
  const [filter, setFilter] = useState<Filter>("pending");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const { data, error } = await (supabase.from("site_updates") as any)
      .select("*")
      .eq("origin", "ai")
      .order("submitted_at", { ascending: false, nullsFirst: false });
    if (error) setMsg(error.message);
    setRows((data ?? []) as SiteUpdate[]);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const visible = useMemo(
    () => (filter === "all" ? rows : rows.filter((r) => r.review_status === filter)),
    [rows, filter],
  );
  const active = useMemo(() => rows.find((r) => r.id === activeId) ?? null, [rows, activeId]);
  const pendingCount = rows.filter((r) => r.review_status === "pending").length;

  useEffect(() => {
    setNote(active?.review_note ?? "");
  }, [activeId, active?.review_note]);

  const patch = (changes: Partial<SiteUpdate>) => {
    if (!activeId) return;
    setRows((prev) => prev.map((r) => (r.id === activeId ? { ...r, ...changes } : r)));
  };

  const saveEdits = async () => {
    if (!active) return;
    setBusy(true);
    setMsg(null);
    const { error } = await (supabase.from("site_updates") as any)
      .update({
        title: active.title.trim() || "Untitled update",
        summary: active.summary,
        body: active.body,
      })
      .eq("id", active.id);
    setBusy(false);
    setMsg(error ? error.message : "Your edits are saved on the draft.");
    if (!error) await refresh();
  };

  const decide = async (decision: "approved" | "rejected" | "pending", publish = false) => {
    if (!active) return;
    setBusy(true);
    setMsg(null);
    const { data: session } = await supabase.auth.getUser();
    const nowIso = new Date().toISOString();
    const payload: Record<string, unknown> = {
      title: active.title.trim() || "Untitled update",
      summary: active.summary,
      body: active.body,
      review_status: decision,
      review_note: note.trim() || null,
      reviewed_by: session.user?.id ?? null,
      reviewed_at: decision === "pending" ? null : nowIso,
    };
    if (decision === "approved" && publish) {
      payload["status"] = "published";
      payload["published_at"] = active.published_at ?? nowIso;
    }
    if (decision !== "approved") {
      payload["status"] = "draft";
      payload["published_at"] = null;
    }
    const { error } = await (supabase.from("site_updates") as any)
      .update(payload)
      .eq("id", active.id);
    setBusy(false);
    if (error) {
      setMsg(error.message);
      return;
    }
    setMsg(
      decision === "rejected"
        ? "Rejected — it stays off the live site."
        : publish
          ? "Approved and published to the live feed."
          : decision === "pending"
            ? "Sent back to the waiting list."
            : "Approved. Publish it whenever you're ready.",
    );
    await refresh();
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-silver-dim">
          <Crown className="h-3.5 w-3.5 text-primary" /> Owner only
        </p>
        <h1 className="text-2xl text-silver-bright md:text-3xl">Update approvals</h1>
        <p className="max-w-2xl text-sm text-silver-dim">
          Anything Apex AI writes lands here first. Nothing reaches the live{" "}
          <Link to="/updates" className="text-primary underline-offset-4 hover:underline">
            updates feed
          </Link>{" "}
          until you approve it — your database refuses to publish an unapproved draft, even on your own
          server. Your own posts in{" "}
          <Link to="/admin/updates" className="text-primary underline-offset-4 hover:underline">
            Site updates
          </Link>{" "}
          publish as normal.
        </p>
        <p className="inline-flex items-center gap-2 text-xs text-silver-dim">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          {pendingCount === 0
            ? "Nothing is waiting on your review."
            : `${pendingCount} draft${pendingCount === 1 ? "" : "s"} waiting on your review.`}
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFilter(f.value)}
            className={`${chip} ${
              filter === f.value
                ? "border-primary/50 bg-primary/10 text-primary"
                : "border-white/10 bg-white/[0.03] text-silver-dim hover:text-silver-bright"
            }`}
          >
            {f.label}
            {f.value === "pending" && pendingCount > 0 ? ` · ${pendingCount}` : ""}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-3">
          {visible.length === 0 && (
            <p className="text-xs text-silver-dim">Nothing here right now.</p>
          )}
          {visible.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setActiveId(r.id)}
              className={`lux-plate block w-full rounded-2xl p-3 text-left ${
                activeId === r.id ? "border-primary/40" : ""
              }`}
            >
              <span className="flex items-center gap-2 text-sm text-silver-bright">
                <Bot className="h-3.5 w-3.5 text-primary" /> {r.title}
              </span>
              {r.summary && (
                <span className="mt-1 block line-clamp-2 text-xs text-silver-dim">{r.summary}</span>
              )}
              <span className="mt-2 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-silver-dim">
                <span className={`${chip} ${reviewChip(r.review_status)}`}>{r.review_status}</span>
                <span>{r.status}</span>
                {r.submitted_at && <span>{new Date(r.submitted_at).toLocaleDateString()}</span>}
              </span>
            </button>
          ))}
        </aside>

        <section className="lux-panel space-y-4 rounded-3xl p-5">
          {!active ? (
            <p className="text-sm text-silver-dim">
              <Sparkles className="mr-2 inline h-4 w-4 text-primary" />
              Pick a draft on the left to read it, edit the wording, then approve or reject it.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-silver-dim">
                <span className={`${chip} ${reviewChip(active.review_status)}`}>
                  {active.review_status}
                </span>
                <span className={`${chip} border-white/10 bg-white/[0.03] text-silver-dim`}>
                  {active.category}
                </span>
                {active.ai_model && (
                  <span className={`${chip} border-white/10 bg-white/[0.03] text-silver-dim`}>
                    {active.ai_model}
                  </span>
                )}
                {active.reviewed_at && <span>reviewed {new Date(active.reviewed_at).toLocaleString()}</span>}
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <label className="space-y-1 text-xs text-silver-dim md:col-span-2">
                  Headline
                  <input
                    value={active.title}
                    onChange={(e) => patch({ title: e.target.value })}
                    className={field}
                  />
                </label>
                <label className="space-y-1 text-xs text-silver-dim md:col-span-2">
                  One-line summary
                  <input
                    value={active.summary ?? ""}
                    onChange={(e) => patch({ summary: e.target.value })}
                    className={field}
                  />
                </label>
                <label className="space-y-1 text-xs text-silver-dim md:col-span-2">
                  Post (markdown)
                  <textarea
                    rows={14}
                    value={active.body}
                    onChange={(e) => patch({ body: e.target.value })}
                    className={field}
                  />
                </label>
                <label className="space-y-1 text-xs text-silver-dim md:col-span-2">
                  Review note (kept internal)
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Why you approved or rejected this"
                    className={field}
                  />
                </label>
              </div>

              {active.ai_prompt && (
                <details className="rounded-2xl border border-white/10 bg-white/[0.02] p-3 text-xs text-silver-dim">
                  <summary className="cursor-pointer text-silver-bright">What the AI was asked</summary>
                  <p className="mt-2 whitespace-pre-wrap">{active.ai_prompt}</p>
                </details>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => void saveEdits()} disabled={busy} className={btn}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save edits
                </button>
                <button
                  type="button"
                  onClick={() => void decide("approved")}
                  disabled={busy}
                  className={btn}
                >
                  <Check className="h-4 w-4" /> Approve only
                </button>
                <button
                  type="button"
                  onClick={() => void decide("approved", true)}
                  disabled={busy}
                  className={btn}
                >
                  <Megaphone className="h-4 w-4" /> Approve &amp; publish
                </button>
                <button
                  type="button"
                  onClick={() => void decide("rejected")}
                  disabled={busy}
                  className={btn}
                >
                  <X className="h-4 w-4" /> Reject
                </button>
                {active.review_status !== "pending" && (
                  <button
                    type="button"
                    onClick={() => void decide("pending")}
                    disabled={busy}
                    className={btn}
                  >
                    Send back to review
                  </button>
                )}
                {active.status === "published" && (
                  <a href={`/updates/${active.slug}`} target="_blank" rel="noreferrer" className={btn}>
                    <ExternalLink className="h-4 w-4" /> View live
                  </a>
                )}
                {msg && <span className="text-xs text-silver-dim">{msg}</span>}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
