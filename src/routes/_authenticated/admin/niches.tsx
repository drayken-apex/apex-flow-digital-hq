import { createFileRoute, redirect } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Trash2, Crown, Target } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { NICHE_STATUSES, NICHE_STATUS_LABEL } from "@/lib/owner-console";

export const Route = createFileRoute("/_authenticated/admin/niches")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Niches — Apex Owner Console" },
      { name: "description", content: "Every niche Apex Flow Solutions serves, tracked and prioritized." },
      { property: "og:title", content: "Niches — Apex Owner Console" },
      { property: "og:description", content: "Every niche Apex Flow Solutions serves, tracked and prioritized." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: NichesPage,
});

type Niche = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  priority: number;
  notes: string | null;
};

function NichesPage() {
  const [rows, setRows] = useState<Niche[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", status: "active", priority: 0, notes: "" });

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data, error } = await (supabase.from("owner_niches") as any)
      .select("id, name, description, status, priority, notes")
      .order("priority", { ascending: false })
      .order("name");
    if (error) setError(error.message);
    setRows((data ?? []) as Niche[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const add = async () => {
    if (!form.name.trim()) {
      setError("Give the niche a name");
      return;
    }
    setSaving(true);
    setError(null);
    const { error } = await (supabase.from("owner_niches") as any).insert({
      name: form.name.trim(),
      description: form.description.trim() || null,
      status: form.status,
      priority: Number(form.priority) || 0,
      notes: form.notes.trim() || null,
    });
    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    setForm({ name: "", description: "", status: "active", priority: 0, notes: "" });
    void refresh();
  };

  const patch = async (id: string, changes: Partial<Niche>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...changes } : r)));
    const { error } = await (supabase.from("owner_niches") as any).update(changes).eq("id", id);
    if (error) setError(error.message);
  };

  const remove = async (id: string) => {
    const { error } = await (supabase.from("owner_niches") as any).delete().eq("id", id);
    if (error) {
      setError(error.message);
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Crown className="h-3.5 w-3.5 text-primary" /> Owner only
        </div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Niches</h1>
        <p className="max-w-2xl text-sm text-silver-dim">
          Every niche you serve or are testing. Add as many as you want — there's no cap. Higher priority sorts
          to the top so your focus list stays obvious.
        </p>
      </header>

      {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}

      <div className="rounded-2xl surface-card p-5">
        <div className="grid gap-3 md:grid-cols-5">
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Niche name (e.g. HVAC contractors)"
            className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none md:col-span-2"
          />
          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="What you do for them"
            className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none md:col-span-2"
          />
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright focus:border-primary/40 focus:outline-none"
          >
            {NICHE_STATUSES.map((s) => (
              <option key={s.value} value={s.value} className="bg-[#0d1016]">
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input
            type="number"
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
            placeholder="Priority"
            className="w-28 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright focus:border-primary/40 focus:outline-none"
          />
          <input
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Private notes"
            className="flex-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void add()}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-black disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add niche
          </button>
        </div>
      </div>

      <div className="rounded-2xl surface-card">
        {loading ? (
          <div className="flex items-center gap-2 p-8 text-sm text-silver-dim">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading niches…
          </div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-silver-dim">
            <Target className="mx-auto mb-2 h-5 w-5 text-primary" />
            No niches yet. Add the first one above.
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.05]">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-[200px] flex-1">
                  <div className="text-sm font-medium text-silver-bright">{r.name}</div>
                  {r.description && <div className="text-xs text-silver-dim">{r.description}</div>}
                  {r.notes && <div className="mt-1 text-xs text-silver-dim/70">{r.notes}</div>}
                </div>
                <select
                  value={r.status}
                  onChange={(e) => void patch(r.id, { status: e.target.value })}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-silver-bright focus:border-primary/40 focus:outline-none"
                >
                  {NICHE_STATUSES.map((s) => (
                    <option key={s.value} value={s.value} className="bg-[#0d1016]">
                      {s.label}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={r.priority}
                  onChange={(e) => void patch(r.id, { priority: Number(e.target.value) })}
                  className="w-20 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-silver-bright focus:border-primary/40 focus:outline-none"
                  aria-label={`Priority for ${r.name}`}
                />
                <span className="text-xs text-silver-dim">{NICHE_STATUS_LABEL[r.status] ?? r.status}</span>
                <button
                  type="button"
                  onClick={() => void remove(r.id)}
                  className="rounded-full p-2 text-silver-dim transition-colors hover:text-red-300"
                  aria-label={`Remove ${r.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
