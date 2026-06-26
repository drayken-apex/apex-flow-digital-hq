import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Map } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ROADMAP_STATUSES, ROADMAP_STATUS_LABEL, ROADMAP_STATUS_TONE, type RoadmapStatus } from "@/lib/discovery-constants";
import { formatDateTime } from "@/lib/project-constants";

export const Route = createFileRoute("/_authenticated/admin/roadmaps/")({
  component: RoadmapsIndex,
});

type Row = {
  id: string;
  title: string;
  status: RoadmapStatus;
  organization_id: string;
  created_at: string;
  organization: { name: string } | null;
};

function RoadmapsIndex() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<RoadmapStatus | "all">("all");

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("roadmaps")
        .select("id, title, status, organization_id, created_at, organization:organizations(name)")
        .order("created_at", { ascending: false });
      setRows((data ?? []) as Row[]);
      setLoading(false);
    })();
  }, []);

  const filtered = status === "all" ? rows : rows.filter((r) => r.status === status);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Roadmaps</h1>
        <p className="text-sm text-silver-dim">Strategic plans presented to organizations.</p>
      </div>
      <select value={status} onChange={(e) => setStatus(e.target.value as RoadmapStatus | "all")} className="rounded-full border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright">
        <option value="all" className="bg-[#0b0f14]">All statuses</option>
        {ROADMAP_STATUSES.map((s) => <option key={s} value={s} className="bg-[#0b0f14]">{ROADMAP_STATUS_LABEL[s]}</option>)}
      </select>

      <div className="rounded-2xl surface-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-white/[0.03] text-left text-xs uppercase tracking-wider text-silver-dim">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Organization</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Created</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-silver-dim">Loading…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-12 text-center text-silver-dim">
                <Map className="mx-auto mb-2 h-6 w-6 opacity-50" />
                No roadmaps yet. Create one from a completed discovery.
              </td></tr>
            ) : filtered.map((r) => (
              <tr key={r.id} className="border-t border-white/[0.04] hover:bg-white/[0.02]">
                <td className="px-4 py-3">
                  <Link to="/admin/roadmaps/$id" params={{ id: r.id }} className="text-silver-bright hover:text-primary">{r.title}</Link>
                </td>
                <td className="px-4 py-3 text-silver-dim">{r.organization?.name ?? "—"}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs ${ROADMAP_STATUS_TONE[r.status]}`}>{ROADMAP_STATUS_LABEL[r.status]}</span>
                </td>
                <td className="px-4 py-3 text-silver-dim">{formatDateTime(r.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
