import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Building2, Plus, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  FLOW_PILLARS,
  ORGANIZATION_TYPES,
  PILLAR_LABEL,
  RELATIONSHIP_STATUSES,
  STATUS_LABEL,
  STATUS_TONE,
  TYPE_LABEL,
  type FlowPillar,
  type OrganizationType,
  type RelationshipStatus,
  formatDateTime,
} from "@/lib/org-constants";

export const Route = createFileRoute("/_authenticated/admin/organizations/")({
  component: OrganizationsIndex,
});

type Row = {
  id: string;
  name: string;
  organization_type: OrganizationType;
  flow_pillar: FlowPillar | null;
  relationship_status: RelationshipStatus;
  city: string | null;
  state: string | null;
  updated_at: string;
};

type SortKey = "name" | "updated_at" | "relationship_status";

function OrganizationsIndex() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [pillar, setPillar] = useState<FlowPillar | "all">("all");
  const [status, setStatus] = useState<RelationshipStatus | "all">("all");
  const [type, setType] = useState<OrganizationType | "all">("all");
  const [sort, setSort] = useState<SortKey>("updated_at");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("organizations")
        .select("id, name, organization_type, flow_pillar, relationship_status, city, state, updated_at")
        .order("updated_at", { ascending: false });
      setRows((data ?? []) as Row[]);
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    let r = rows.filter((row) => {
      if (pillar !== "all" && row.flow_pillar !== pillar) return false;
      if (status !== "all" && row.relationship_status !== status) return false;
      if (type !== "all" && row.organization_type !== type) return false;
      if (term && !row.name.toLowerCase().includes(term)) return false;
      return true;
    });
    r = [...r].sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "relationship_status")
        return a.relationship_status.localeCompare(b.relationship_status);
      return b.updated_at.localeCompare(a.updated_at);
    });
    return r;
  }, [rows, q, pillar, status, type, sort]);

  const createBlank = async () => {
    setCreating(true);
    const { data, error } = await supabase
      .from("organizations")
      .insert({ name: "New organization", relationship_status: "lead" })
      .select("id")
      .single();
    setCreating(false);
    if (!error && data) navigate({ to: "/admin/organizations/$id", params: { id: data.id } });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-silver-bright">Organizations</h1>
          <p className="text-sm text-silver-dim">Permanent profiles for every client relationship.</p>
        </div>
        <button
          onClick={createBlank}
          disabled={creating}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] hover:bg-primary/90 disabled:opacity-60"
        >
          <Plus className="h-4 w-4" /> New organization
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-dim" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name…"
            className="w-full rounded-full border border-white/10 bg-white/[0.02] py-2 pl-10 pr-4 text-sm text-silver-bright outline-none focus:border-primary/50"
          />
        </div>
        <Select value={pillar} onChange={(v) => setPillar(v as FlowPillar | "all")} label="Pillar">
          <option value="all">All pillars</option>
          {FLOW_PILLARS.map((p) => <option key={p} value={p}>{PILLAR_LABEL[p]}</option>)}
        </Select>
        <Select value={status} onChange={(v) => setStatus(v as RelationshipStatus | "all")} label="Status">
          <option value="all">All statuses</option>
          {RELATIONSHIP_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </Select>
        <Select value={type} onChange={(v) => setType(v as OrganizationType | "all")} label="Type">
          <option value="all">All types</option>
          {ORGANIZATION_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
        </Select>
        <Select value={sort} onChange={(v) => setSort(v as SortKey)} label="Sort">
          <option value="updated_at">Most recent</option>
          <option value="name">Name (A–Z)</option>
          <option value="relationship_status">Status</option>
        </Select>
      </div>

      <div className="rounded-2xl surface-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-white/[0.03] text-left text-xs uppercase tracking-wider text-silver-dim">
            <tr>
              <th className="px-4 py-3">Organization</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Pillar</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Updated</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-silver-dim">Loading…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-12 text-center text-silver-dim">
                <Building2 className="mx-auto mb-2 h-6 w-6 opacity-50" />
                No organizations match your filters yet.
              </td></tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} className="border-t border-white/[0.04] hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <Link to="/admin/organizations/$id" params={{ id: r.id }} className="text-silver-bright hover:text-primary">
                      {r.name}
                    </Link>
                    {(r.city || r.state) && (
                      <div className="text-xs text-silver-dim">{[r.city, r.state].filter(Boolean).join(", ")}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-silver-dim">{TYPE_LABEL[r.organization_type]}</td>
                  <td className="px-4 py-3 text-silver-dim">{r.flow_pillar ? PILLAR_LABEL[r.flow_pillar] : "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs ${STATUS_TONE[r.relationship_status]}`}>
                      {STATUS_LABEL[r.relationship_status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-silver-dim">{formatDateTime(r.updated_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Select({
  value, onChange, label, children,
}: { value: string; onChange: (v: string) => void; label: string; children: React.ReactNode }) {
  return (
    <label className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.02] px-3 py-1.5 text-xs text-silver-dim">
      <span className="uppercase tracking-wider">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent text-sm text-silver-bright outline-none"
      >
        {/* children must render <option className="bg-[#0b0f14]"> */}
        {children}
      </select>
    </label>
  );
}
