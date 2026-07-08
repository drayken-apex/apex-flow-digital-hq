import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Circle, FileText, Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHero, Section } from "@/components/site/Section";
import {
  PROJECT_STATUS_LABEL,
  PROJECT_STATUS_TONE,
  PROJECT_TYPE_LABEL,
  PROJECT_PRIORITY_LABEL,
  PRIORITY_TONE,
  formatDate,
  formatDateTime,
  type ProjectStatus,
  type ProjectType,
  type ProjectPriority,
} from "@/lib/project-constants";

export const Route = createFileRoute("/_authenticated/portal/projects/$id")({
  component: PortalProjectDetail,
});

type Project = {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  priority: ProjectPriority;
  project_type: ProjectType;
  start_date: string | null;
  target_date: string | null;
  completed_at: string | null;
  organization_id: string;
  organizations?: { name: string } | null;
};

type Milestone = {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  status: string;
  completed_at: string | null;
};

type Doc = {
  id: string;
  name: string;
  description: string | null;
  document_kind: string;
  file_url: string | null;
  created_at: string;
};

type Timeline = {
  id: string;
  event_type: string;
  description: string;
  occurred_at: string;
};

function PortalProjectDetail() {
  const { id } = Route.useParams();
  const [project, setProject] = useState<Project | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [timeline, setTimeline] = useState<Timeline[]>([]);

  useEffect(() => {
    (async () => {
      const [p, m, d, t] = await Promise.all([
        supabase
          .from("organization_projects")
          .select("id, name, description, status, priority, project_type, start_date, target_date, completed_at, organization_id, organizations(name)")
          .eq("id", id)
          .maybeSingle(),
        supabase.from("project_milestones").select("id, title, description, due_date, status, completed_at").eq("project_id", id).order("due_date", { ascending: true, nullsFirst: false }),
        supabase.from("project_documents").select("id, name, description, document_kind, file_url, created_at").eq("project_id", id).order("created_at", { ascending: false }),
        supabase.from("project_timeline").select("id, event_type, description, occurred_at").eq("project_id", id).order("occurred_at", { ascending: false }).limit(50),
      ]);
      setProject((p.data as unknown as Project) ?? null);
      setMilestones((m.data as Milestone[]) ?? []);
      setDocs((d.data as Doc[]) ?? []);
      setTimeline((t.data as Timeline[]) ?? []);
    })();
  }, [id]);

  if (!project) {
    return <Section><div className="text-silver-dim">Loading…</div></Section>;
  }

  const completed = milestones.filter((m) => m.status === "completed").length;
  const pct = milestones.length ? Math.round((completed / milestones.length) * 100) : 0;

  return (
    <>
      <PageHero eyebrow={project.organizations?.name ?? "Project"} title={project.name} description={project.description ?? undefined} />
      <Section>
        <Link to="/portal/projects" className="mb-6 inline-flex items-center gap-2 text-sm text-silver-dim hover:text-silver-bright">
          <ArrowLeft className="h-4 w-4" /> All projects
        </Link>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-6">
            <div className="rounded-2xl surface-card p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs ${PROJECT_STATUS_TONE[project.status]}`}>{PROJECT_STATUS_LABEL[project.status]}</span>
                <span className={`rounded-full px-2.5 py-1 text-xs ${PRIORITY_TONE[project.priority]}`}>{PROJECT_PRIORITY_LABEL[project.priority]}</span>
                <span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-silver-dim">{PROJECT_TYPE_LABEL[project.project_type]}</span>
              </div>
              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                <Meta label="Start" value={formatDate(project.start_date)} />
                <Meta label="Target" value={formatDate(project.target_date)} />
                <Meta label="Completed" value={formatDate(project.completed_at)} />
              </div>
            </div>

            <div className="rounded-2xl surface-card p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-silver-bright">Milestones</h2>
                <span className="text-xs text-silver-dim">{completed}/{milestones.length} · {pct}%</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-5 space-y-3">
                {milestones.length === 0 ? (
                  <p className="text-sm text-silver-dim">Milestones will appear here once your delivery plan is finalized.</p>
                ) : milestones.map((m) => (
                  <div key={m.id} className="flex gap-3 rounded-xl border border-white/[0.06] p-3">
                    {m.status === "completed" ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="mt-0.5 h-5 w-5 shrink-0 text-silver-dim" />
                    )}
                    <div className="flex-1">
                      <div className="font-medium text-silver-bright">{m.title}</div>
                      {m.description && <div className="mt-1 text-xs text-silver-dim">{m.description}</div>}
                      <div className="mt-1 text-xs text-silver-dim">
                        Due {formatDate(m.due_date)}
                        {m.completed_at ? ` · Completed ${formatDate(m.completed_at)}` : ""}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl surface-card p-6">
              <h2 className="font-display text-lg font-semibold text-silver-bright">Documents</h2>
              <div className="mt-4 space-y-2">
                {docs.length === 0 ? (
                  <p className="text-sm text-silver-dim">Contracts, briefs, and deliverables will show up here as your team shares them.</p>
                ) : docs.map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] p-3">
                    <div className="flex items-center gap-3">
                      <FileText className="h-4 w-4 text-silver-dim" />
                      <div>
                        <div className="text-sm text-silver-bright">{d.name}</div>
                        <div className="text-xs text-silver-dim">{d.document_kind} · {formatDate(d.created_at)}</div>
                      </div>
                    </div>
                    {d.file_url && (
                      <a href={d.file_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-xs text-silver-bright hover:bg-white/[0.04]">
                        <Download className="h-3.5 w-3.5" /> Download
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <aside className="rounded-2xl surface-card p-6">
            <h2 className="font-display text-lg font-semibold text-silver-bright">Activity</h2>
            <div className="mt-4 space-y-3">
              {timeline.length === 0 ? (
                <p className="text-sm text-silver-dim">Project activity — status changes, milestone completions, updates — will stream in here.</p>
              ) : timeline.map((t) => (
                <div key={t.id} className="border-l border-white/10 pl-3">
                  <div className="text-xs uppercase tracking-wider text-silver-dim">{t.event_type.replace(/_/g, " ")}</div>
                  <div className="text-sm text-silver-bright">{t.description}</div>
                  <div className="text-xs text-silver-dim">{formatDateTime(t.occurred_at)}</div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-silver-dim">{label}</div>
      <div className="text-silver-bright">{value}</div>
    </div>
  );
}
