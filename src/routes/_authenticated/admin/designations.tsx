import { createFileRoute, redirect } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Trash2, Crown, Network } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { DESIGNATION_LEVELS, DESIGNATION_LEVEL_LABEL } from "@/lib/owner-console";

export const Route = createFileRoute("/_authenticated/admin/designations")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Designations — Apex Owner Console" },
      { name: "description", content: "Your organization chart: every title, department and reporting line." },
      { property: "og:title", content: "Designations — Apex Owner Console" },
      { property: "og:description", content: "Your organization chart: every title, department and reporting line." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: DesignationsPage,
});

type Designation = {
  id: string;
  title: string;
  department: string | null;
  level: string;
  reports_to_id: string | null;
  description: string | null;
  sort_order: number;
  active: boolean;
};

function DesignationsPage() {
  const [rows, setRows] = useState<Designation[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    department: "",
    level: "staff",
    reports_to_id: "",
    description: "",
  });

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data, error } = await (supabase.from("org_designations") as any)
      .select("id, title, department, level, reports_to_id, description, sort_order, active")
      .order("sort_order")
      .order("title");
    if (error) setError(error.message);
    setRows((data ?? []) as Designation[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const titleById = useMemo(() => new Map(rows.map((r) => [r.id, r.title])), [rows]);

  const grouped = useMemo(() => {
    const map = new Map<string, Designation[]>();
    for (const r of rows) {
      const key = r.department || "Unassigned";
      map.set(key, [...(map.get(key) ?? []), r]);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [rows]);

  const add = async () => {
    if (!form.title.trim()) {
      setError("Give the designation a title");
      return;
    }
    setSaving(true);
    setError(null);
    const { error } = await (supabase.from("org_designations") as any).insert({
      title: form.title.trim(),
      department: form.department.trim() || null,
      level: form.level,
      reports_to_id: form.reports_to_id || null,
      description: form.description.trim() || null,
      sort_order: (rows.at(-1)?.sort_order ?? 0) + 10,
    });
    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    setForm({ title: "", department: "", level: "staff", reports_to_id: "", description: "" });
    void refresh();
  };

  const patch = async (id: string, changes: Partial<Designation>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...changes } : r)));
    const { error } = await (supabase.from("org_designations") as any).update(changes).eq("id", id);
    if (error) setError(error.message);
  };

  const remove = async (id: string) => {
    const { error } = await (supabase.from("org_designations") as any).delete().eq("id", id);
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
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Designations</h1>
        <p className="max-w-2xl text-sm text-silver-dim">
          Your full organization chart — CFO, lead generators, technicians, the manager above them, and anything
          else you add. Every title here becomes assignable when you set up an account.
        </p>
      </header>

      {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}

      <div className="rounded-2xl surface-card p-5">
        <div className="grid gap-3 md:grid-cols-4">
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Title (e.g. Lead Generator)"
            className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none"
          />
          <input
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
            placeholder="Department (e.g. Growth)"
            className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none"
          />
          <select
            value={form.level}
            onChange={(e) => setForm({ ...form, level: e.target.value })}
            className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright focus:border-primary/40 focus:outline-none"
          >
            {DESIGNATION_LEVELS.map((l) => (
              <option key={l.value} value={l.value} className="bg-[#0d1016]">
                {l.label}
              </option>
            ))}
          </select>
          <select
            value={form.reports_to_id}
            onChange={(e) => setForm({ ...form, reports_to_id: e.target.value })}
            className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright focus:border-primary/40 focus:outline-none"
          >
            <option value="" className="bg-[#0d1016]">Reports to — nobody</option>
            {rows.map((r) => (
              <option key={r.id} value={r.id} className="bg-[#0d1016]">
                {r.title}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="What this role owns"
            className="flex-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void add()}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-black disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add designation
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 rounded-2xl surface-card p-8 text-sm text-silver-dim">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading designations…
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl surface-card p-8 text-center text-sm text-silver-dim">
          <Network className="mx-auto mb-2 h-5 w-5 text-primary" /> No designations yet.
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([department, list]) => (
            <div key={department} className="rounded-2xl surface-card">
              <div className="border-b border-white/[0.06] px-5 py-3 text-xs uppercase tracking-[0.16em] text-silver-dim">
                {department}
              </div>
              <ul className="divide-y divide-white/[0.05]">
                {list.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                    <div className="min-w-[220px] flex-1">
                      <div className="text-sm font-medium text-silver-bright">{r.title}</div>
                      {r.description && <div className="text-xs text-silver-dim">{r.description}</div>}
                      <div className="mt-1 text-xs text-silver-dim/70">
                        {DESIGNATION_LEVEL_LABEL[r.level] ?? r.level}
                        {r.reports_to_id ? ` · reports to ${titleById.get(r.reports_to_id) ?? "—"}` : " · top of chart"}
                      </div>
                    </div>
                    <select
                      value={r.level}
                      onChange={(e) => void patch(r.id, { level: e.target.value })}
                      className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-silver-bright focus:border-primary/40 focus:outline-none"
                    >
                      {DESIGNATION_LEVELS.map((l) => (
                        <option key={l.value} value={l.value} className="bg-[#0d1016]">
                          {l.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={r.reports_to_id ?? ""}
                      onChange={(e) => void patch(r.id, { reports_to_id: e.target.value || null })}
                      className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-silver-bright focus:border-primary/40 focus:outline-none"
                    >
                      <option value="" className="bg-[#0d1016]">Reports to — nobody</option>
                      {rows
                        .filter((o) => o.id !== r.id)
                        .map((o) => (
                          <option key={o.id} value={o.id} className="bg-[#0d1016]">
                            {o.title}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => void patch(r.id, { active: !r.active })}
                      className={`rounded-full px-3 py-1.5 text-xs transition-colors ${
                        r.active ? "bg-primary/10 text-primary" : "bg-white/[0.05] text-silver-dim"
                      }`}
                    >
                      {r.active ? "Active" : "Inactive"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void remove(r.id)}
                      className="rounded-full p-2 text-silver-dim transition-colors hover:text-red-300"
                      aria-label={`Remove ${r.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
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
