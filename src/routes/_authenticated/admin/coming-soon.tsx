import { createFileRoute, redirect } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Trash2, Crown, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { INITIATIVE_STATUSES, INITIATIVE_STATUS_LABEL, shortDate } from "@/lib/owner-console";

export const Route = createFileRoute("/_authenticated/admin/coming-soon")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Coming Soon Board — Apex Owner Console" },
      { name: "description", content: "Anything new you want to track, from idea to live." },
      { property: "og:title", content: "Coming Soon Board — Apex Owner Console" },
      { property: "og:description", content: "Anything new you want to track, from idea to live." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ComingSoonPage,
});

type Initiative = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  status: string;
  target_date: string | null;
  sort_order: number;
  created_at: string;
};

function ComingSoonPage() {
  const [rows, setRows] = useState<Initiative[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", description: "", category: "", status: "idea", target_date: "" });

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data, error } = await (supabase.from("owner_initiatives") as any)
      .select("id, title, description, category, status, target_date, sort_order, created_at")
      .order("sort_order")
      .order("created_at", { ascending: false });
    if (error) setError(error.message);
    setRows((data ?? []) as Initiative[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const columns = useMemo(
    () =>
      INITIATIVE_STATUSES.map((s) => ({
        ...s,
        items: rows.filter((r) => r.status === s.value),
      })),
    [rows],
  );

  const add = async () => {
    if (!form.title.trim()) {
      setError("Give it a name");
      return;
    }
    setSaving(true);
    setError(null);
    const { error } = await (supabase.from("owner_initiatives") as any).insert({
      title: form.title.trim(),
      description: form.description.trim() || null,
      category: form.category.trim() || null,
      status: form.status,
      target_date: form.target_date || null,
    });
    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    setForm({ title: "", description: "", category: "", status: "idea", target_date: "" });
    void refresh();
  };

  const patch = async (id: string, changes: Partial<Initiative>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...changes } : r)));
    const { error } = await (supabase.from("owner_initiatives") as any).update(changes).eq("id", id);
    if (error) setError(error.message);
  };

  const remove = async (id: string) => {
    const { error } = await (supabase.from("owner_initiatives") as any).delete().eq("id", id);
    if (error) {
      setError(error.message);
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const inputClass =
    "rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none";

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Crown className="h-3.5 w-3.5 text-primary" /> Owner only
        </div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Coming Soon Board</h1>
        <p className="max-w-2xl text-sm text-silver-dim">
          Your private board for anything new you decide to track — services, tools, hires, markets. Nobody else
          in the console can see it.
        </p>
      </header>

      {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}

      <div className="rounded-2xl surface-card p-5">
        <div className="grid gap-3 md:grid-cols-5">
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="What are you tracking?" className={`${inputClass} md:col-span-2`} />
          <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Category" className={inputClass} />
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className={inputClass}
          >
            {INITIATIVE_STATUSES.map((s) => (
              <option key={s.value} value={s.value} className="bg-[#0d1016]">
                {s.label}
              </option>
            ))}
          </select>
          <input type="date" value={form.target_date} onChange={(e) => setForm({ ...form, target_date: e.target.value })} className={inputClass} aria-label="Target date" />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Notes / what needs to happen" className={`flex-1 ${inputClass}`} />
          <button
            type="button"
            onClick={() => void add()}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-black disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 rounded-2xl surface-card p-8 text-sm text-silver-dim">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading board…
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl surface-card p-8 text-center text-sm text-silver-dim">
          <Sparkles className="mx-auto mb-2 h-5 w-5 text-primary" /> Nothing on the board yet.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {columns
            .filter((c) => c.items.length > 0)
            .map((c) => (
              <div key={c.value} className="rounded-2xl surface-card">
                <div className="border-b border-white/[0.06] px-5 py-3 text-xs uppercase tracking-[0.16em] text-silver-dim">
                  {c.label} · {c.items.length}
                </div>
                <ul className="divide-y divide-white/[0.05]">
                  {c.items.map((r) => (
                    <li key={r.id} className="px-5 py-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-medium text-silver-bright">{r.title}</div>
                          {r.category && <div className="text-xs text-primary/80">{r.category}</div>}
                          {r.description && <div className="mt-1 text-xs text-silver-dim">{r.description}</div>}
                          <div className="mt-1 text-xs text-silver-dim/70">
                            Target {shortDate(r.target_date)} · added {shortDate(r.created_at)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void remove(r.id)}
                          className="rounded-full p-1.5 text-silver-dim transition-colors hover:text-red-300"
                          aria-label={`Remove ${r.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <select
                        value={r.status}
                        onChange={(e) => void patch(r.id, { status: e.target.value })}
                        className="mt-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-silver-bright focus:border-primary/40 focus:outline-none"
                        aria-label={`Status for ${r.title}`}
                      >
                        {INITIATIVE_STATUSES.map((s) => (
                          <option key={s.value} value={s.value} className="bg-[#0d1016]">
                            {INITIATIVE_STATUS_LABEL[s.value]}
                          </option>
                        ))}
                      </select>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
