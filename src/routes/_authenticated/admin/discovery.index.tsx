import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Compass, Plus, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  DISCOVERY_STATUSES, DISCOVERY_STATUS_LABEL, DISCOVERY_STATUS_TONE, type DiscoveryStatus,
} from "@/lib/discovery-constants";
import { formatDateTime } from "@/lib/project-constants";

export const Route = createFileRoute("/_authenticated/admin/discovery/")({
  component: DiscoveryIndex,
});

type Row = {
  id: string;
  organization_id: string;
  status: DiscoveryStatus;
  scheduled_at: string | null;
  completed_at: string | null;
  created_at: string;
  organization: { name: string } | null;
};

function DiscoveryIndex() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Row[]>([]);
  const [orgs, setOrgs] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<DiscoveryStatus | "all">("all");
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newOrgId, setNewOrgId] = useState("");

  useEffect(() => {
    (async () => {
      const [{ data: d }, { data: o }] = await Promise.all([
        supabase
          .from("discoveries")
          .select("id, organization_id, status, scheduled_at, completed_at, created_at, organization:organizations(name)")
          .order("created_at", { ascending: false }),
        supabase.from("organizations").select("id, name").order("name"),
      ]);
      setRows((d ?? []) as Row[]);
      setOrgs((o ?? []) as { id: string; name: string }[]);
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (status !== "all" && r.status !== status) return false;
      if (term && !(r.organization?.name ?? "").toLowerCase().includes(term)) return false;
      return true;
    });
  }, [rows, q, status]);

  const create = async () => {
    if (!newOrgId) return;
    setCreating(true);
    const { data, error } = await supabase
      .from("discoveries")
      .insert({ organization_id: newOrgId, status: "requested" })
      .select("id")
      .single();
    setCreating(false);
    setShowCreate(false);
    if (!error && data) navigate({ to: "/admin/discovery/$id", params: { id: data.id } });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-silver-bright">Discovery</h1>
          <p className="text-sm text-silver-dim">Consultations that become Apex roadmaps.</p>
        </div>
        <button onClick={() => setShowCreate((v) => !v)} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] hover:bg-primary/90">
          <Plus className="h-4 w-4" /> New discovery
        </button>
      </div>

      {showCreate && (
        <div className="rounded-2xl surface-card p-4 flex flex-wrap items-center gap-3">
          <select value={newOrgId} onChange={(e) => setNewOrgId(e.target.value)} className="rounded-full border border-white/10 bg-white/[0.02] px-4 py-2 text-sm text-silver-bright">
            <option value="" className="bg-[#0b0f14]">Select organization…</option>
            {orgs.map((o) => <option key={o.id} value={o.id} className="bg-[#0b0f14]">{o.name}</option>)}
          </select>
          <button onClick={create} disabled={!newOrgId || creating} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] disabled:opacity-60">
            Create
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-dim" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by organization…" className="w-full rounded-full border border-white/10 bg-white/[0.02] py-2 pl-10 pr-4 text-sm text-silver-bright outline-none focus:border-primary/50" />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value as DiscoveryStatus | "all")} className="rounded-full border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright">
          <option value="all" className="bg-[#0b0f14]">All statuses</option>
          {DISCOVERY_STATUSES.map((s) => <option key={s} value={s} className="bg-[#0b0f14]">{DISCOVERY_STATUS_LABEL[s]}</option>)}
        </select>
      </div>

      <div className="rounded-2xl surface-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-white/[0.03] text-left text-xs uppercase tracking-wider text-silver-dim">
            <tr>
              <th className="px-4 py-3">Organization</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Scheduled</th>
              <th className="px-4 py-3">Completed</th>
              <th className="px-4 py-3">Created</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-silver-dim">Loading…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-12 text-center text-silver-dim">
                <Compass className="mx-auto mb-2 h-6 w-6 opacity-50" />
                No discoveries yet.
              </td></tr>
            ) : filtered.map((r) => (
              <tr key={r.id} className="border-t border-white/[0.04] hover:bg-white/[0.02]">
                <td className="px-4 py-3">
                  <Link to="/admin/discovery/$id" params={{ id: r.id }} className="text-silver-bright hover:text-primary">
                    {r.organization?.name ?? "—"}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs ${DISCOVERY_STATUS_TONE[r.status]}`}>
                    {DISCOVERY_STATUS_LABEL[r.status]}
                  </span>
                </td>
                <td className="px-4 py-3 text-silver-dim">{r.scheduled_at ? formatDateTime(r.scheduled_at) : "—"}</td>
                <td className="px-4 py-3 text-silver-dim">{r.completed_at ? formatDateTime(r.completed_at) : "—"}</td>
                <td className="px-4 py-3 text-silver-dim">{formatDateTime(r.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
