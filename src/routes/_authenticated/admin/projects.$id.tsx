import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { ArrowLeft, Plus, Trash2, CheckCircle2, Circle, FileText, UserPlus, Tag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getInternalNotes, setInternalNotes } from "@/lib/internal-notes";
import { HealthScore } from "@/components/admin/HealthScore";
import {
  PROJECT_STATUSES,
  PROJECT_STATUS_LABEL,
  PROJECT_STATUS_TONE,
  PROJECT_TYPES,
  PROJECT_TYPE_LABEL,
  PROJECT_PRIORITIES,
  PROJECT_PRIORITY_LABEL,
  PRIORITY_TONE,
  formatDate,
  formatDateTime,
  type ProjectStatus,
  type ProjectType,
  type ProjectPriority,
} from "@/lib/project-constants";
import { FLOW_PILLARS, PILLAR_LABEL, type FlowPillar } from "@/lib/org-constants";

export const Route = createFileRoute("/_authenticated/admin/projects/$id")({
  component: AdminProjectDetail,
});

type Project = {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  priority: ProjectPriority;
  project_type: ProjectType;
  flow_pillar: FlowPillar | null;
  start_date: string | null;
  target_date: string | null;
  completed_at: string | null;
  organization_id: string;
  organizations?: { name: string } | null;
};

type Milestone = { id: string; title: string; description: string | null; due_date: string | null; status: string; assigned_employee_id: string | null; completed_at: string | null };
type Doc = { id: string; name: string; description: string | null; document_kind: string; file_url: string | null; created_at: string };
type Emp = { id: string; user_id: string; role_label: string | null };
type Area = { id: string; area: string };
type Tline = { id: string; event_type: string; description: string; occurred_at: string };

const INPUT = "w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50";

function AdminProjectDetail() {
  const { id } = Route.useParams();
  const [project, setProject] = useState<Project | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [emps, setEmps] = useState<Emp[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [timeline, setTimeline] = useState<Tline[]>([]);
  const [internalNotes, setInternalNotesState] = useState("");

  const load = useCallback(async () => {
    const [p, m, d, e, a, t] = await Promise.all([
      supabase.from("organization_projects").select("id, name, description, status, priority, project_type, flow_pillar, start_date, target_date, completed_at, organization_id, organizations(name)").eq("id", id).maybeSingle(),
      supabase.from("project_milestones").select("id, title, description, due_date, status, assigned_employee_id, completed_at").eq("project_id", id).order("due_date", { ascending: true, nullsFirst: false }),
      supabase.from("project_documents").select("id, name, description, document_kind, file_url, created_at").eq("project_id", id).order("created_at", { ascending: false }),
      supabase.from("project_employees").select("id, user_id, role_label").eq("project_id", id),
      supabase.from("project_areas").select("id, area").eq("project_id", id),
      supabase.from("project_timeline").select("id, event_type, description, occurred_at").eq("project_id", id).order("occurred_at", { ascending: false }).limit(100),
    ]);
    setProject((p.data as unknown as Project) ?? null);
    setMilestones((m.data as Milestone[]) ?? []);
    setDocs((d.data as Doc[]) ?? []);
    setEmps((e.data as Emp[]) ?? []);
    setAreas((a.data as Area[]) ?? []);
    setTimeline((t.data as Tline[]) ?? []);
    setInternalNotesState(await getInternalNotes("organization_projects", id));
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const patch = async (fields: Partial<Omit<Project, "organizations">>) => {
    await supabase.from("organization_projects").update(fields).eq("id", id);
    load();
  };

  if (!project) return <div className="text-silver-dim">Loading…</div>;

  return (
    <div className="space-y-6">
      <Link to="/admin/projects" className="inline-flex items-center gap-2 text-sm text-silver-dim hover:text-silver-bright">
        <ArrowLeft className="h-4 w-4" /> All projects
      </Link>

      <div>
        <div className="text-xs uppercase tracking-[0.18em] text-silver-dim">{project.organizations?.name ?? "Organization"}</div>
        <input
          value={project.name}
          onChange={(e) => setProject({ ...project, name: e.target.value })}
          onBlur={(e) => patch({ name: e.target.value })}
          className="mt-1 w-full bg-transparent font-display text-3xl font-semibold text-silver-bright outline-none"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <span className={`rounded-full px-2.5 py-1 text-xs ${PROJECT_STATUS_TONE[project.status]}`}>{PROJECT_STATUS_LABEL[project.status]}</span>
          <span className={`rounded-full px-2.5 py-1 text-xs ${PRIORITY_TONE[project.priority]}`}>{PROJECT_PRIORITY_LABEL[project.priority]}</span>
          <span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-silver-dim">{PROJECT_TYPE_LABEL[project.project_type]}</span>
          {project.flow_pillar && <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs text-primary">{PILLAR_LABEL[project.flow_pillar]}</span>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <HealthScore kind="project" id={project.id} />
          {/* Settings */}
          <Card title="Project settings">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Status">
                <select value={project.status} onChange={(e) => patch({ status: e.target.value as ProjectStatus })} className={INPUT}>
                  {PROJECT_STATUSES.map((s) => <option key={s} value={s} className="bg-[#0b0f14]">{PROJECT_STATUS_LABEL[s]}</option>)}
                </select>
              </Field>
              <Field label="Priority">
                <select value={project.priority} onChange={(e) => patch({ priority: e.target.value as ProjectPriority })} className={INPUT}>
                  {PROJECT_PRIORITIES.map((p) => <option key={p} value={p} className="bg-[#0b0f14]">{PROJECT_PRIORITY_LABEL[p]}</option>)}
                </select>
              </Field>
              <Field label="Type">
                <select value={project.project_type} onChange={(e) => patch({ project_type: e.target.value as ProjectType })} className={INPUT}>
                  {PROJECT_TYPES.map((t) => <option key={t} value={t} className="bg-[#0b0f14]">{PROJECT_TYPE_LABEL[t]}</option>)}
                </select>
              </Field>
              <Field label="Flow Pillar">
                <select value={project.flow_pillar ?? ""} onChange={(e) => patch({ flow_pillar: (e.target.value || null) as FlowPillar | null })} className={INPUT}>
                  <option value="" className="bg-[#0b0f14]">— None —</option>
                  {FLOW_PILLARS.map((p) => <option key={p} value={p} className="bg-[#0b0f14]">{PILLAR_LABEL[p]}</option>)}
                </select>
              </Field>
              <Field label="Start date">
                <input type="date" value={project.start_date ?? ""} onChange={(e) => patch({ start_date: e.target.value || null })} className={INPUT} />
              </Field>
              <Field label="Target completion">
                <input type="date" value={project.target_date ?? ""} onChange={(e) => patch({ target_date: e.target.value || null })} className={INPUT} />
              </Field>
              <Field label="Completed">
                <input type="date" value={project.completed_at ? project.completed_at.slice(0, 10) : ""} onChange={(e) => patch({ completed_at: e.target.value ? new Date(e.target.value).toISOString() : null })} className={INPUT} />
              </Field>
            </div>
            <Field label="Description">
              <textarea value={project.description ?? ""} onChange={(e) => setProject({ ...project, description: e.target.value })} onBlur={(e) => patch({ description: e.target.value || null })} className={INPUT} rows={3} />
            </Field>
            <Field label="Internal notes (staff only)">
              <textarea value={internalNotes} onChange={(e) => setInternalNotesState(e.target.value)} onBlur={(e) => void setInternalNotes("organization_projects", id, e.target.value)} className={INPUT} rows={3} />
            </Field>
          </Card>

          <MilestonesCard projectId={id} items={milestones} onChange={load} />
          <AreasCard projectId={id} items={areas} onChange={load} />
          <DocumentsCard projectId={id} organizationId={project.organization_id} items={docs} onChange={load} />
          <EmployeesCard projectId={id} items={emps} onChange={load} />
        </div>

        <aside>
          <Card title="Activity timeline">
            <div className="space-y-3">
              {timeline.length === 0 ? (
                <p className="text-sm text-silver-dim">No activity yet.</p>
              ) : timeline.map((t) => (
                <div key={t.id} className="border-l border-white/10 pl-3">
                  <div className="text-xs uppercase tracking-wider text-silver-dim">{t.event_type.replace(/_/g, " ")}</div>
                  <div className="text-sm text-silver-bright">{t.description}</div>
                  <div className="text-xs text-silver-dim">{formatDateTime(t.occurred_at)}</div>
                </div>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function MilestonesCard({ projectId, items, onChange }: { projectId: string; items: Milestone[]; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ title: "", description: "", due_date: "" });
  const add = async () => {
    if (!draft.title.trim()) return;
    await supabase.from("project_milestones").insert({
      project_id: projectId, title: draft.title.trim(), description: draft.description || null,
      due_date: draft.due_date || null, status: "pending",
    });
    setDraft({ title: "", description: "", due_date: "" }); setOpen(false); onChange();
  };
  const complete = async (m: Milestone) => {
    await supabase.from("project_milestones").update({ status: "completed", completed_at: new Date().toISOString() }).eq("id", m.id);
    onChange();
  };
  const remove = async (id: string) => { await supabase.from("project_milestones").delete().eq("id", id); onChange(); };
  return (
    <Card title="Milestones" action={<AddButton onClick={() => setOpen((v) => !v)} />}>
      {open && (
        <div className="mb-3 grid gap-2 rounded-xl border border-white/10 p-3">
          <input placeholder="Milestone title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={INPUT} />
          <textarea placeholder="Description" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={INPUT} rows={2} />
          <input type="date" value={draft.due_date} onChange={(e) => setDraft({ ...draft, due_date: e.target.value })} className={INPUT} />
          <div className="flex justify-end"><button onClick={add} className="rounded-full bg-primary px-4 py-2 text-sm text-[#08111c]">Add milestone</button></div>
        </div>
      )}
      {items.length === 0 ? <p className="text-sm text-silver-dim">No milestones yet.</p> : (
        <div className="space-y-2">
          {items.map((m) => (
            <div key={m.id} className="flex items-start gap-3 rounded-xl border border-white/[0.06] p-3">
              <button onClick={() => m.status !== "completed" && complete(m)} className="mt-0.5">
                {m.status === "completed" ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> : <Circle className="h-5 w-5 text-silver-dim hover:text-primary" />}
              </button>
              <div className="flex-1">
                <div className="text-silver-bright">{m.title}</div>
                {m.description && <div className="text-xs text-silver-dim">{m.description}</div>}
                <div className="text-xs text-silver-dim">Due {formatDate(m.due_date)}{m.completed_at ? ` · Completed ${formatDate(m.completed_at)}` : ""}</div>
              </div>
              <button onClick={() => remove(m.id)} className="text-silver-dim hover:text-rose-400"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function AreasCard({ projectId, items, onChange }: { projectId: string; items: Area[]; onChange: () => void }) {
  const [val, setVal] = useState("");
  const add = async () => {
    if (!val.trim()) return;
    await supabase.from("project_areas").insert({ project_id: projectId, area: val.trim() });
    setVal(""); onChange();
  };
  const remove = async (id: string) => { await supabase.from("project_areas").delete().eq("id", id); onChange(); };
  return (
    <Card title="Areas of improvement" icon={Tag}>
      <div className="flex gap-2">
        <input value={val} onChange={(e) => setVal(e.target.value)} placeholder="e.g. Lead response time" className={INPUT} />
        <button onClick={add} className="rounded-full bg-primary px-4 py-2 text-sm text-[#08111c]">Add</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.length === 0 ? <p className="text-sm text-silver-dim">None yet.</p> : items.map((a) => (
          <span key={a.id} className="inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-xs text-silver-bright">
            {a.area}
            <button onClick={() => remove(a.id)} className="text-silver-dim hover:text-rose-400"><Trash2 className="h-3 w-3" /></button>
          </span>
        ))}
      </div>
    </Card>
  );
}

function DocumentsCard({ projectId, organizationId, items, onChange }: { projectId: string; organizationId: string; items: Doc[]; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ name: "", document_kind: "deliverable", file_url: "", description: "" });
  const add = async () => {
    if (!draft.name.trim()) return;
    await supabase.from("project_documents").insert({
      project_id: projectId, organization_id: organizationId,
      name: draft.name.trim(), document_kind: draft.document_kind,
      file_url: draft.file_url || null, description: draft.description || null,
    });
    setDraft({ name: "", document_kind: "deliverable", file_url: "", description: "" });
    setOpen(false); onChange();
  };
  const remove = async (id: string) => { await supabase.from("project_documents").delete().eq("id", id); onChange(); };
  return (
    <Card title="Documents" icon={FileText} action={<AddButton onClick={() => setOpen((v) => !v)} />}>
      {open && (
        <div className="mb-3 grid gap-2 rounded-xl border border-white/10 p-3">
          <input placeholder="Document name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={INPUT} />
          <select value={draft.document_kind} onChange={(e) => setDraft({ ...draft, document_kind: e.target.value })} className={INPUT}>
            {["contract", "image", "pdf", "note", "deliverable"].map((k) => <option key={k} value={k} className="bg-[#0b0f14]">{k}</option>)}
          </select>
          <input placeholder="File URL (optional)" value={draft.file_url} onChange={(e) => setDraft({ ...draft, file_url: e.target.value })} className={INPUT} />
          <textarea placeholder="Description" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={INPUT} rows={2} />
          <div className="flex justify-end"><button onClick={add} className="rounded-full bg-primary px-4 py-2 text-sm text-[#08111c]">Save document</button></div>
        </div>
      )}
      {items.length === 0 ? <p className="text-sm text-silver-dim">No documents yet.</p> : (
        <div className="space-y-2">
          {items.map((d) => (
            <div key={d.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] p-3">
              <div>
                <div className="text-sm text-silver-bright">{d.name}</div>
                <div className="text-xs text-silver-dim">{d.document_kind} · {formatDate(d.created_at)}</div>
              </div>
              <div className="flex items-center gap-2">
                {d.file_url && <a href={d.file_url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">Open</a>}
                <button onClick={() => remove(d.id)} className="text-silver-dim hover:text-rose-400"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function EmployeesCard({ projectId, items, onChange }: { projectId: string; items: Emp[]; onChange: () => void }) {
  const [uid, setUid] = useState("");
  const [role, setRole] = useState("");
  const add = async () => {
    if (!uid.trim()) return;
    await supabase.from("project_employees").insert({ project_id: projectId, user_id: uid.trim(), role_label: role || null });
    setUid(""); setRole(""); onChange();
  };
  const remove = async (id: string) => { await supabase.from("project_employees").delete().eq("id", id); onChange(); };
  return (
    <Card title="Assigned employees" icon={UserPlus}>
      <div className="grid gap-2 sm:grid-cols-[2fr_1fr_auto]">
        <input placeholder="User ID (UUID)" value={uid} onChange={(e) => setUid(e.target.value)} className={INPUT} />
        <input placeholder="Role label" value={role} onChange={(e) => setRole(e.target.value)} className={INPUT} />
        <button onClick={add} className="rounded-full bg-primary px-4 py-2 text-sm text-[#08111c]">Assign</button>
      </div>
      <div className="mt-3 space-y-2">
        {items.length === 0 ? <p className="text-sm text-silver-dim">No employees assigned.</p> : items.map((e) => (
          <div key={e.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] p-3">
            <div>
              <div className="font-mono text-xs text-silver-bright">{e.user_id}</div>
              <div className="text-xs text-silver-dim">{e.role_label ?? "Team member"}</div>
            </div>
            <button onClick={() => remove(e.id)} className="text-silver-dim hover:text-rose-400"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Card({ title, icon: Icon, action, children }: { title: string; icon?: React.ComponentType<{ className?: string }>; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl surface-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-silver-bright">
          {Icon && <Icon className="h-4 w-4 text-primary" />} {title}
        </h2>
        {action}
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-xs uppercase tracking-wider text-silver-dim">{label}</span>
      {children}
    </label>
  );
}

function AddButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-xs text-silver-bright hover:bg-white/[0.04]">
      <Plus className="h-3.5 w-3.5" /> Add
    </button>
  );
}
