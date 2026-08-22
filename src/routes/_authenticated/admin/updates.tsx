import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Crown, ExternalLink, Loader2, Megaphone, Plus, Save, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { UPDATE_CATEGORIES, type SiteUpdate } from "@/lib/site-updates.functions";

export const Route = createFileRoute("/_authenticated/admin/updates")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Site Updates — Apex Owner Console" },
      {
        name: "description",
        content: "Write and publish updates straight to the Apex website from the owner console.",
      },
      { property: "og:title", content: "Site Updates — Apex Owner Console" },
      { property: "og:description", content: "Owner publishing for the public Apex updates feed." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UpdatesAdminPage,
});

const field =
  "w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/40 focus:outline-none";
const btn =
  "inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-silver-bright transition hover:border-primary/40 hover:text-primary disabled:opacity-50";
const chip =
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] uppercase tracking-[0.12em]";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function UpdatesAdminPage() {
  const [rows, setRows] = useState<SiteUpdate[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const { data, error } = await (supabase.from("site_updates") as any)
      .select("*")
      .order("updated_at", { ascending: false });
    if (error) setMsg(error.message);
    setRows((data ?? []) as SiteUpdate[]);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const active = useMemo(() => rows.find((r) => r.id === activeId) ?? null, [rows, activeId]);

  const patch = (changes: Partial<SiteUpdate>) => {
    if (!activeId) return;
    setRows((prev) => prev.map((r) => (r.id === activeId ? { ...r, ...changes } : r)));
  };

  const create = async () => {
    setBusy(true);
    setMsg(null);
    const { data: session } = await supabase.auth.getUser();
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
    const { data, error } = await (supabase.from("site_updates") as any)
      .insert({
        slug: `update-${stamp}`,
        title: "New update",
        body: "",
        category: "update",
        status: "draft",
        author_id: session.user?.id ?? null,
        author_name: "Drayken",
      })
      .select("*")
      .single();
    setBusy(false);
    if (error) {
      setMsg(error.message);
      return;
    }
    setRows((prev) => [data as SiteUpdate, ...prev]);
    setActiveId((data as SiteUpdate).id);
  };

  const save = async (publish?: boolean) => {
    if (!active) return;
    setBusy(true);
    setMsg(null);
    const nextStatus = publish === undefined ? active.status : publish ? "published" : "draft";
    const slug = slugify(active.slug || active.title) || `update-${Date.now()}`;
    const { error } = await (supabase.from("site_updates") as any)
      .update({
        slug,
        title: active.title.trim() || "Untitled update",
        summary: active.summary,
        body: active.body,
        category: active.category,
        pinned: active.pinned,
        status: nextStatus,
        published_at:
          nextStatus === "published" ? (active.published_at ?? new Date().toISOString()) : null,
      })
      .eq("id", active.id);
    setBusy(false);
    if (error) {
      setMsg(error.message);
      return;
    }
    setMsg(nextStatus === "published" ? "Published to the website." : "Saved as a draft.");
    await refresh();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("site_updates").delete().eq("id", id);
    if (error) {
      setMsg(error.message);
      return;
    }
    if (activeId === id) setActiveId(null);
    await refresh();
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-silver-dim">
          <Crown className="h-3.5 w-3.5 text-primary" /> Owner only
        </p>
        <h1 className="text-2xl text-silver-bright md:text-3xl">Site updates</h1>
        <p className="max-w-2xl text-sm text-silver-dim">
          Write a post here and it appears on the public{" "}
          <Link to="/updates" className="text-primary underline-offset-4 hover:underline">
            updates feed
          </Link>{" "}
          the moment you publish. Everything lives in your own database, so it keeps working the same
          way when the site runs on your server. Anything Apex AI drafts waits for you in{" "}
          <Link to="/admin/update-approvals" className="text-primary underline-offset-4 hover:underline">
            Update approvals
          </Link>{" "}
          before it can go live.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="space-y-3">
          <button type="button" onClick={create} disabled={busy} className={`${btn} w-full justify-center`}>
            <Plus className="h-4 w-4" /> New post
          </button>
          {rows.length === 0 && <p className="text-xs text-silver-dim">No posts yet.</p>}
          {rows.map((r) => (
            <div key={r.id} className={`lux-plate group rounded-2xl p-3 ${activeId === r.id ? "border-primary/40" : ""}`}>
              <button type="button" onClick={() => setActiveId(r.id)} className="w-full text-left">
                <span className="block text-sm text-silver-bright">{r.title}</span>
                <span className="mt-1 flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-silver-dim">
                  <span
                    className={`${chip} ${
                      r.status === "published"
                        ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200"
                        : "border-white/10 bg-white/[0.03] text-silver-dim"
                    }`}
                  >
                    {r.status}
                  </span>
                  {r.category}
                </span>
              </button>
              <div className="mt-2 flex items-center justify-end">
                <button
                  type="button"
                  aria-label={`Delete ${r.title}`}
                  onClick={() => void remove(r.id)}
                  className="text-silver-dim opacity-0 transition group-hover:opacity-100 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </aside>

        <section className="lux-panel space-y-4 rounded-3xl p-5">
          {!active ? (
            <p className="text-sm text-silver-dim">
              <Megaphone className="mr-2 inline h-4 w-4 text-primary" />
              Pick a post on the left, or start a new one.
            </p>
          ) : (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="space-y-1 text-xs text-silver-dim md:col-span-2">
                  Headline
                  <input value={active.title} onChange={(e) => patch({ title: e.target.value })} className={field} />
                </label>
                <label className="space-y-1 text-xs text-silver-dim">
                  Web address
                  <input
                    value={active.slug}
                    onChange={(e) => patch({ slug: e.target.value })}
                    className={field}
                  />
                </label>
                <label className="space-y-1 text-xs text-silver-dim">
                  Kind of post
                  <select
                    value={active.category}
                    onChange={(e) => patch({ category: e.target.value })}
                    className={field}
                  >
                    {UPDATE_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value} className="bg-[#0d1016]">
                        {c.label}
                      </option>
                    ))}
                  </select>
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
                <label className="flex items-center gap-2 text-xs text-silver-dim">
                  <input
                    type="checkbox"
                    checked={active.pinned}
                    onChange={(e) => patch({ pinned: e.target.checked })}
                  />
                  Pin to the top of the feed
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => void save()} disabled={busy} className={btn}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
                </button>
                {active.status === "published" ? (
                  <button type="button" onClick={() => void save(false)} disabled={busy} className={btn}>
                    Unpublish
                  </button>
                ) : (
                  <button type="button" onClick={() => void save(true)} disabled={busy} className={btn}>
                    <Megaphone className="h-4 w-4" /> Publish to the website
                  </button>
                )}
                {active.status === "published" && (
                  <a
                    href={`/updates/${active.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className={btn}
                  >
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
