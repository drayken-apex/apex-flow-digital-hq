import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FolderKanban } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  PROJECT_STATUS_LABEL,
  PROJECT_STATUS_TONE,
  PROJECT_TYPE_LABEL,
  PROJECT_PRIORITY_LABEL,
  PRIORITY_TONE,
  formatDate,
  type ProjectStatus,
  type ProjectType,
  type ProjectPriority,
} from "@/lib/project-constants";

export const Route = createFileRoute("/_authenticated/employee/projects")({
  component: EmployeeProjects,
});

type Row = {
  id: string;
  name: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  project_type: ProjectType;
  target_date: string | null;
  organizations?: { name: string } | null;
};

function EmployeeProjects() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) { setLoading(false); return; }
      const { data: assigns } = await supabase.from("project_employees").select("project_id").eq("user_id", u.user.id);
      const ids = (assigns ?? []).map((a) => a.project_id);
      if (ids.length === 0) { setRows([]); setLoading(false); return; }
      const { data } = await supabase
        .from("organization_projects")
        .select("id, name, status, priority, project_type, target_date, organizations(name)")
        .in("id", ids)
        .order("updated_at", { ascending: false });
      setRows((data ?? []) as unknown as Row[]);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">My projects</h1>
        <p className="text-sm text-silver-dim">Projects you've been assigned to deliver.</p>
      </div>
      <div className="rounded-2xl surface-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-silver-dim">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-silver-dim">
            <FolderKanban className="mx-auto mb-2 h-6 w-6 opacity-50" />
            No projects assigned to you yet.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-white/[0.03] text-left text-xs uppercase tracking-wider text-silver-dim">
              <tr>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Organization</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Target</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-white/[0.04] hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <Link to="/admin/projects/$id" params={{ id: r.id }} className="text-silver-bright hover:text-primary">{r.name}</Link>
                  </td>
                  <td className="px-4 py-3 text-silver-dim">{r.organizations?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-silver-dim">{PROJECT_TYPE_LABEL[r.project_type]}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs ${PRIORITY_TONE[r.priority]}`}>{PROJECT_PRIORITY_LABEL[r.priority]}</span></td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs ${PROJECT_STATUS_TONE[r.status]}`}>{PROJECT_STATUS_LABEL[r.status]}</span></td>
                  <td className="px-4 py-3 text-silver-dim">{formatDate(r.target_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
