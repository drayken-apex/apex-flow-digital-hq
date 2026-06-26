import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Sparkles, Plus, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  CAPABILITY_CATEGORIES,
  CATEGORY_LABEL,
  type CapabilityCategory,
} from "@/lib/capability-constants";

export const Route = createFileRoute("/_authenticated/admin/capabilities/")({
  component: AdminCapabilities,
});

type Row = {
  id: string;
  name: string;
  slug: string;
  category: CapabilityCategory;
  is_active: boolean;
  is_public_preview: boolean;
  display_order: number;
};

function AdminCapabilities() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<CapabilityCategory | "all">("all");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("capabilities")
        .select("id, name, slug, category, is_active, is_public_preview, display_order")
        .order("display_order", { ascending: true });
      setRows((data ?? []) as Row[]);
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (cat !== "all" && r.category !== cat) return false;
      if (term && !r.name.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [rows, q, cat]);

  const createBlank = async () => {
    setCreating(true);
    const slug = `new-capability-${Date.now()}`;
    const { data, error } = await supabase
      .from("capabilities")
      .insert({ name: "New capability", slug, category: "other" })
      .select("id")
      .single();
    setCreating(false);
    if (!error && data) navigate({ to: "/admin/capabilities/$id", params: { id: data.id } });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-silver-bright">Capability Catalog</h1>
          <p className="text-sm text-silver-dim">Private pricing and capabilities offered to approved organizations.</p>
        </div>
        <button
          onClick={createBlank}
          disabled={creating}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] hover:bg-primary/90 disabled:opacity-60"
        >
          <Plus className="h-4 w-4" /> New capability
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-dim" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search capabilities…"
            className="w-full rounded-full border border-white/10 bg-white/[0.02] py-2 pl-10 pr-4 text-sm text-silver-bright outline-none focus:border-primary/50"
          />
        </div>
        <label className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.02] px-3 py-1.5 text-xs text-silver-dim">
          <span className="uppercase tracking-wider">Category</span>
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value as CapabilityCategory | "all")}
            className="bg-transparent text-sm text-silver-bright outline-none"
          >
            <option value="all" className="bg-[#0b0f14]">All</option>
            {CAPABILITY_CATEGORIES.map((c) => (
              <option key={c} value={c} className="bg-[#0b0f14]">{CATEGORY_LABEL[c]}</option>
            ))}
          </select>
        </label>
        <Link
          to="/admin/capabilities/requests" as any
          className="ml-auto text-xs text-silver-dim hover:text-silver-bright"
        >
          View pricing requests →
        </Link>
      </div>

      <div className="rounded-2xl surface-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-white/[0.03] text-left text-xs uppercase tracking-wider text-silver-dim">
            <tr>
              <th className="px-4 py-3">Capability</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Active</th>
              <th className="px-4 py-3">Public preview</th>
              <th className="px-4 py-3">Order</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-silver-dim">Loading…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-12 text-center text-silver-dim">
                <Sparkles className="mx-auto mb-2 h-6 w-6 opacity-50" />
                No capabilities match.
              </td></tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} className="border-t border-white/[0.04] hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <Link to="/admin/capabilities/$id" params={{ id: r.id }} className="text-silver-bright hover:text-primary">
                      {r.name}
                    </Link>
                    <div className="text-xs text-silver-dim">{r.slug}</div>
                  </td>
                  <td className="px-4 py-3 text-silver-dim">{CATEGORY_LABEL[r.category]}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs ${r.is_active ? "bg-emerald-500/15 text-emerald-300" : "bg-white/10 text-silver-dim"}`}>
                      {r.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-silver-dim">{r.is_public_preview ? "Yes" : "No"}</td>
                  <td className="px-4 py-3 text-silver-dim">{r.display_order}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
