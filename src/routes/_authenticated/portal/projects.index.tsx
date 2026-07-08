import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FolderKanban, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHero, Section } from "@/components/site/Section";
import {
  PROJECT_STATUS_LABEL,
  PROJECT_STATUS_TONE,
  PROJECT_TYPE_LABEL,
  formatDate,
  type ProjectStatus,
  type ProjectType,
} from "@/lib/project-constants";

export const Route = createFileRoute("/_authenticated/portal/projects/")({
  component: PortalProjects,
});

type Row = {
  id: string;
  name: string;
  status: ProjectStatus;
  project_type: ProjectType;
  target_date: string | null;
  completed_at: string | null;
  updated_at: string;
  organization_id: string;
  organizations?: { name: string } | null;
};

function PortalProjects() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("organization_projects")
        .select(
          "id, name, status, project_type, target_date, completed_at, updated_at, organization_id, organizations(name)",
        )
        .order("updated_at", { ascending: false });
      setRows((data ?? []) as unknown as Row[]);
      setLoading(false);
    })();
  }, []);

  return (
    <>
      <PageHero eyebrow="Portal" title="Your projects" description="Live status across every initiative Apex is delivering for your organization." />
      <Section>
        <Link to="/portal" className="mb-6 inline-flex items-center gap-2 text-sm text-silver-dim hover:text-silver-bright">
          <ArrowLeft className="h-4 w-4" /> Back to portal
        </Link>
        <div className="rounded-2xl surface-card overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-silver-dim">Loading your projects…</div>
          ) : rows.length === 0 ? (
            <div className="p-12 text-center text-silver-dim">
              <FolderKanban className="mx-auto mb-2 h-6 w-6 opacity-50" />
              No active projects yet. Your Apex team will set these up right after Discovery is complete.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-white/[0.03] text-left text-xs uppercase tracking-wider text-silver-dim">
                <tr>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Target</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-white/[0.04] hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <Link to="/portal/projects/$id" params={{ id: r.id }} className="text-silver-bright hover:text-primary">
                        {r.name}
                      </Link>
                      {r.organizations?.name && (
                        <div className="text-xs text-silver-dim">{r.organizations.name}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-silver-dim">{PROJECT_TYPE_LABEL[r.project_type]}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs ${PROJECT_STATUS_TONE[r.status]}`}>
                        {PROJECT_STATUS_LABEL[r.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-silver-dim">{formatDate(r.target_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Section>
    </>
  );
}
