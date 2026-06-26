import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft, Save, Plus, Trash2, FileText, MessageSquare,
  Calendar, Briefcase, Users, UserPlus, Clock, Mail,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { HealthScore } from "@/components/admin/HealthScore";
import type { Database } from "@/integrations/supabase/types";
import { inviteOrganizationUser } from "@/lib/admin-invite.functions";
import {
  FLOW_PILLARS, ORGANIZATION_TYPES, PILLAR_LABEL, RELATIONSHIP_STATUSES,
  STATUS_LABEL, STATUS_TONE, TYPE_LABEL,
  type FlowPillar, type OrganizationType, type RelationshipStatus,
  formatDateTime,
} from "@/lib/org-constants";

export const Route = createFileRoute("/_authenticated/admin/organizations/$id")({
  component: OrganizationDetail,
});

type Org = Database["public"]["Tables"]["organizations"]["Row"];
type Contact = Database["public"]["Tables"]["organization_contacts"]["Row"];
type Employee = Database["public"]["Tables"]["organization_employees"]["Row"] & {
  profile?: { full_name: string | null } | null;
};
type Project = Database["public"]["Tables"]["organization_projects"]["Row"];
type Consultation = Database["public"]["Tables"]["organization_consultations"]["Row"];
type Doc = Database["public"]["Tables"]["organization_documents"]["Row"];
type Note = Database["public"]["Tables"]["organization_notes"]["Row"];
type Timeline = Database["public"]["Tables"]["organization_timeline"]["Row"];

function OrganizationDetail() {
  const { id } = Route.useParams();
  const [org, setOrg] = useState<Org | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [timeline, setTimeline] = useState<Timeline[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const reloadChildren = useCallback(async () => {
    const [c, e, p, co, d, n, t] = await Promise.all([
      supabase.from("organization_contacts").select("*").eq("organization_id", id).order("is_primary", { ascending: false }),
      supabase.from("organization_employees").select("*").eq("organization_id", id),
      supabase.from("organization_projects").select("*").eq("organization_id", id).order("created_at", { ascending: false }),
      supabase.from("organization_consultations").select("*").eq("organization_id", id).order("scheduled_at", { ascending: false, nullsFirst: false }),
      supabase.from("organization_documents").select("*").eq("organization_id", id).order("created_at", { ascending: false }),
      supabase.from("organization_notes").select("*").eq("organization_id", id).order("created_at", { ascending: false }),
      supabase.from("organization_timeline").select("*").eq("organization_id", id).order("occurred_at", { ascending: false }).limit(100),
    ]);
    setContacts((c.data ?? []) as Contact[]);
    setEmployees((e.data ?? []) as Employee[]);
    setProjects((p.data ?? []) as Project[]);
    setConsultations((co.data ?? []) as Consultation[]);
    setDocs((d.data ?? []) as Doc[]);
    setNotes((n.data ?? []) as Note[]);
    setTimeline((t.data ?? []) as Timeline[]);
  }, [id]);

  const reload = useCallback(async () => {
    const { data } = await supabase.from("organizations").select("*").eq("id", id).maybeSingle();
    setOrg(data as Org | null);
    await reloadChildren();
  }, [id, reloadChildren]);

  useEffect(() => { reload(); }, [reload]);

  const patch = (k: keyof Org, v: unknown) => org && setOrg({ ...org, [k]: v as never });

  const save = async () => {
    if (!org) return;
    setSaving(true);
    const { id: _id, created_at, updated_at, source_lead_id, created_by, ...payload } = org;
    void _id; void created_at; void updated_at; void source_lead_id; void created_by;
    await supabase.from("organizations").update(payload).eq("id", id);
    setSaving(false);
    setSavedAt(new Date().toLocaleTimeString());
    await reloadChildren();
    const { data } = await supabase.from("organizations").select("*").eq("id", id).maybeSingle();
    setOrg(data as Org | null);
  };

  if (!org) return <div className="text-sm text-silver-dim">Loading organization…</div>;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link to="/admin/organizations" className="inline-flex items-center gap-2 text-sm text-silver-dim hover:text-silver-bright">
          <ArrowLeft className="h-4 w-4" /> Back to organizations
        </Link>
        <span className={`inline-flex rounded-full px-3 py-1 text-xs ${STATUS_TONE[org.relationship_status]}`}>
          {STATUS_LABEL[org.relationship_status]}
        </span>
      </div>

      <header>
        <h1 className="font-display text-3xl font-semibold text-silver-bright">{org.name}</h1>
        <p className="mt-1 text-sm text-silver-dim">
          {TYPE_LABEL[org.organization_type]}{org.flow_pillar ? ` · ${PILLAR_LABEL[org.flow_pillar]}` : ""}
          {" · Updated "}{formatDateTime(org.updated_at)}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <HealthScore kind="organization" id={org.id} />
          <Card title="Organization information">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Name" value={org.name} onChange={(v) => patch("name", v)} />
              <Input label="Legal name" value={org.legal_name ?? ""} onChange={(v) => patch("legal_name", v || null)} />
              <SelectField label="Type" value={org.organization_type} onChange={(v) => patch("organization_type", v as OrganizationType)}>
                {ORGANIZATION_TYPES.map((t) => <option key={t} value={t} className="bg-[#0b0f14]">{TYPE_LABEL[t]}</option>)}
              </SelectField>
              <Input label="Industry" value={org.industry ?? ""} onChange={(v) => patch("industry", v || null)} />
              <Input label="Website" value={org.website ?? ""} onChange={(v) => patch("website", v || null)} />
              <Input label="Email" value={org.email ?? ""} onChange={(v) => patch("email", v || null)} />
              <Input label="Phone" value={org.phone ?? ""} onChange={(v) => patch("phone", v || null)} />
              <Input label="City" value={org.city ?? ""} onChange={(v) => patch("city", v || null)} />
              <Input label="State" value={org.state ?? ""} onChange={(v) => patch("state", v || null)} />
              <Input label="Postal code" value={org.postal_code ?? ""} onChange={(v) => patch("postal_code", v || null)} />
            </div>
          </Card>

          <Card title="Discovery information">
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField label="Flow Pillar" value={org.flow_pillar ?? ""} onChange={(v) => patch("flow_pillar", (v || null) as FlowPillar | null)}>
                <option value="" className="bg-[#0b0f14]">— Unassigned —</option>
                {FLOW_PILLARS.map((p) => <option key={p} value={p} className="bg-[#0b0f14]">{PILLAR_LABEL[p]}</option>)}
              </SelectField>
              <SelectField label="Relationship status" value={org.relationship_status} onChange={(v) => patch("relationship_status", v as RelationshipStatus)}>
                {RELATIONSHIP_STATUSES.map((s) => <option key={s} value={s} className="bg-[#0b0f14]">{STATUS_LABEL[s]}</option>)}
              </SelectField>
            </div>
            <Textarea label="Areas of improvement" value={org.areas_of_improvement ?? ""} onChange={(v) => patch("areas_of_improvement", v || null)} />
            <Textarea label="Current technology" value={org.current_technology ?? ""} onChange={(v) => patch("current_technology", v || null)} />
            <Textarea label="Summary" value={org.summary ?? ""} onChange={(v) => patch("summary", v || null)} />
          </Card>

          <div className="flex items-center justify-end gap-3">
            <span className="text-xs text-silver-dim">{savedAt ? `Saved at ${savedAt}` : "Changes are auto-logged to the timeline."}</span>
            <button onClick={save} disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] hover:bg-primary/90 disabled:opacity-60">
              <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}
            </button>
          </div>

          <ContactsCard orgId={id} contacts={contacts} onChange={reloadChildren} />
          <InvitePortalCard orgId={id} />
          <EmployeesCard orgId={id} employees={employees} onChange={reloadChildren} />
          <ProjectsCard orgId={id} projects={projects} onChange={reloadChildren} />
          <ConsultationsCard orgId={id} consultations={consultations} onChange={reloadChildren} />
          <DocumentsCard orgId={id} docs={docs} onChange={reloadChildren} />
          <NotesCard orgId={id} notes={notes} onChange={reloadChildren} />
        </div>

        <div className="space-y-6">
          <Card title="Timeline" icon={Clock}>
            {timeline.length === 0 ? (
              <p className="text-sm text-silver-dim">No events yet.</p>
            ) : (
              <ol className="space-y-3">
                {timeline.map((t) => (
                  <li key={t.id} className="border-l-2 border-primary/40 pl-3">
                    <div className="text-xs text-silver-dim">{formatDateTime(t.occurred_at)}</div>
                    <div className="text-sm text-silver-bright">{t.description}</div>
                    <div className="text-xs text-silver-dim capitalize">{t.event_type.replace(/_/g, " ")}</div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ---------- Sub-cards ---------- */

function ContactsCard({ orgId, contacts, onChange }: { orgId: string; contacts: Contact[]; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ full_name: "", title: "", email: "", phone: "", is_primary: false });
  const add = async () => {
    if (!draft.full_name.trim()) return;
    await supabase.from("organization_contacts").insert({
      organization_id: orgId,
      full_name: draft.full_name.trim(),
      title: draft.title || null,
      email: draft.email || null,
      phone: draft.phone || null,
      is_primary: draft.is_primary,
    });
    setDraft({ full_name: "", title: "", email: "", phone: "", is_primary: false });
    setOpen(false);
    onChange();
  };
  const remove = async (id: string) => { await supabase.from("organization_contacts").delete().eq("id", id); onChange(); };
  return (
    <Card title="Primary contacts" icon={Users} action={<AddButton onClick={() => setOpen((v) => !v)} />}>
      {open && (
        <div className="rounded-xl border border-white/10 p-3 grid gap-2 sm:grid-cols-2">
          <Input label="Full name" value={draft.full_name} onChange={(v) => setDraft({ ...draft, full_name: v })} />
          <Input label="Title" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} />
          <Input label="Email" value={draft.email} onChange={(v) => setDraft({ ...draft, email: v })} />
          <Input label="Phone" value={draft.phone} onChange={(v) => setDraft({ ...draft, phone: v })} />
          <label className="flex items-center gap-2 text-sm text-silver-dim">
            <input type="checkbox" checked={draft.is_primary} onChange={(e) => setDraft({ ...draft, is_primary: e.target.checked })} />
            Primary contact
          </label>
          <div className="sm:col-span-2 flex justify-end">
            <button onClick={add} className="rounded-full bg-primary px-4 py-2 text-sm text-[#08111c]">Add</button>
          </div>
        </div>
      )}
      {contacts.length === 0 ? (
        <p className="text-sm text-silver-dim">No contacts yet.</p>
      ) : contacts.map((c) => (
        <Row key={c.id} onRemove={() => remove(c.id)}>
          <div className="font-medium text-silver-bright">{c.full_name}{c.is_primary && <span className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-xs text-primary">Primary</span>}</div>
          <div className="text-xs text-silver-dim">{[c.title, c.email, c.phone].filter(Boolean).join(" · ") || "—"}</div>
        </Row>
      ))}
    </Card>
  );
}

function EmployeesCard({ orgId, employees, onChange }: { orgId: string; employees: Employee[]; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ user_id: "", role_label: "" });
  const add = async () => {
    if (!draft.user_id.trim()) return;
    await supabase.from("organization_employees").insert({
      organization_id: orgId, user_id: draft.user_id.trim(), role_label: draft.role_label || null,
    });
    setDraft({ user_id: "", role_label: "" });
    setOpen(false);
    onChange();
  };
  const remove = async (id: string) => { await supabase.from("organization_employees").delete().eq("id", id); onChange(); };
  return (
    <Card title="Assigned employees" icon={UserPlus} action={<AddButton onClick={() => setOpen((v) => !v)} />}>
      {open && (
        <div className="rounded-xl border border-white/10 p-3 grid gap-2 sm:grid-cols-2">
          <Input label="User ID (auth.users.id)" value={draft.user_id} onChange={(v) => setDraft({ ...draft, user_id: v })} />
          <Input label="Role" value={draft.role_label} onChange={(v) => setDraft({ ...draft, role_label: v })} />
          <div className="sm:col-span-2 flex justify-end">
            <button onClick={add} className="rounded-full bg-primary px-4 py-2 text-sm text-[#08111c]">Assign</button>
          </div>
        </div>
      )}
      {employees.length === 0 ? (
        <p className="text-sm text-silver-dim">No employees assigned yet.</p>
      ) : employees.map((e) => (
        <Row key={e.id} onRemove={() => remove(e.id)}>
          <div className="font-mono text-xs text-silver-bright">{e.user_id}</div>
          <div className="text-xs text-silver-dim">{e.role_label ?? "Team member"}</div>
        </Row>
      ))}
    </Card>
  );
}

function ProjectsCard({ orgId, projects, onChange }: { orgId: string; projects: Project[]; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<{ name: string; description: string; status: "planned" | "in_progress" | "review" | "completed" | "on_hold" | "cancelled" }>({ name: "", description: "", status: "planned" });
  const add = async () => {
    if (!draft.name.trim()) return;
    await supabase.from("organization_projects").insert({
      organization_id: orgId, name: draft.name.trim(), description: draft.description || null, status: draft.status,
    });
    setDraft({ name: "", description: "", status: "planned" });
    setOpen(false);
    onChange();
  };
  const remove = async (id: string) => { await supabase.from("organization_projects").delete().eq("id", id); onChange(); };
  return (
    <Card title="Projects" icon={Briefcase} action={<AddButton onClick={() => setOpen((v) => !v)} />}>
      {open && (
        <div className="rounded-xl border border-white/10 p-3 grid gap-2">
          <Input label="Project name" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />
          <Textarea label="Description" value={draft.description} onChange={(v) => setDraft({ ...draft, description: v })} />
          <SelectField label="Status" value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as typeof draft.status })}>
            {(["planned", "in_progress", "review", "completed", "on_hold", "cancelled"] as const).map((s) => (
              <option key={s} value={s} className="bg-[#0b0f14]">{s.replace(/_/g, " ")}</option>
            ))}
          </SelectField>
          <div className="flex justify-end"><button onClick={add} className="rounded-full bg-primary px-4 py-2 text-sm text-[#08111c]">Create project</button></div>
        </div>
      )}
      {projects.length === 0 ? (
        <p className="text-sm text-silver-dim">No projects yet.</p>
      ) : projects.map((p) => (
        <Row key={p.id} onRemove={() => remove(p.id)}>
          <div className="font-medium text-silver-bright">{p.name}</div>
          <div className="text-xs text-silver-dim capitalize">{p.status.replace(/_/g, " ")}{p.description ? ` · ${p.description}` : ""}</div>
        </Row>
      ))}
    </Card>
  );
}

function ConsultationsCard({ orgId, consultations, onChange }: { orgId: string; consultations: Consultation[]; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ title: "", scheduled_at: "", summary: "" });
  const add = async () => {
    await supabase.from("organization_consultations").insert({
      organization_id: orgId,
      title: draft.title || null,
      scheduled_at: draft.scheduled_at ? new Date(draft.scheduled_at).toISOString() : null,
      summary: draft.summary || null,
    });
    setDraft({ title: "", scheduled_at: "", summary: "" });
    setOpen(false);
    onChange();
  };
  const complete = async (id: string) => {
    await supabase.from("organization_consultations").update({ completed_at: new Date().toISOString() }).eq("id", id);
    onChange();
  };
  const remove = async (id: string) => { await supabase.from("organization_consultations").delete().eq("id", id); onChange(); };
  return (
    <Card title="Consultations" icon={Calendar} action={<AddButton onClick={() => setOpen((v) => !v)} />}>
      {open && (
        <div className="rounded-xl border border-white/10 p-3 grid gap-2">
          <Input label="Title" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} />
          <Input label="Scheduled at" type="datetime-local" value={draft.scheduled_at} onChange={(v) => setDraft({ ...draft, scheduled_at: v })} />
          <Textarea label="Summary" value={draft.summary} onChange={(v) => setDraft({ ...draft, summary: v })} />
          <div className="flex justify-end"><button onClick={add} className="rounded-full bg-primary px-4 py-2 text-sm text-[#08111c]">Schedule</button></div>
        </div>
      )}
      {consultations.length === 0 ? (
        <p className="text-sm text-silver-dim">No consultations yet.</p>
      ) : consultations.map((c) => (
        <Row key={c.id} onRemove={() => remove(c.id)} extra={!c.completed_at && (
          <button onClick={() => complete(c.id)} className="text-xs text-primary hover:underline">Mark complete</button>
        )}>
          <div className="font-medium text-silver-bright">{c.title ?? "Consultation"}</div>
          <div className="text-xs text-silver-dim">
            {c.scheduled_at ? `Scheduled ${formatDateTime(c.scheduled_at)}` : "Unscheduled"}
            {c.completed_at ? ` · Completed ${formatDateTime(c.completed_at)}` : ""}
          </div>
        </Row>
      ))}
    </Card>
  );
}

function DocumentsCard({ orgId, docs, onChange }: { orgId: string; docs: Doc[]; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ name: "", description: "", file_url: "" });
  const add = async () => {
    if (!draft.name.trim()) return;
    await supabase.from("organization_documents").insert({
      organization_id: orgId,
      name: draft.name.trim(),
      description: draft.description || null,
      file_url: draft.file_url || null,
    });
    setDraft({ name: "", description: "", file_url: "" });
    setOpen(false);
    onChange();
  };
  const remove = async (id: string) => { await supabase.from("organization_documents").delete().eq("id", id); onChange(); };
  return (
    <Card title="Documents" icon={FileText} action={<AddButton onClick={() => setOpen((v) => !v)} />}>
      {open && (
        <div className="rounded-xl border border-white/10 p-3 grid gap-2">
          <Input label="Name" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />
          <Input label="URL" value={draft.file_url} onChange={(v) => setDraft({ ...draft, file_url: v })} />
          <Textarea label="Description" value={draft.description} onChange={(v) => setDraft({ ...draft, description: v })} />
          <div className="flex justify-end"><button onClick={add} className="rounded-full bg-primary px-4 py-2 text-sm text-[#08111c]">Save document</button></div>
        </div>
      )}
      {docs.length === 0 ? (
        <p className="text-sm text-silver-dim">No documents yet.</p>
      ) : docs.map((d) => (
        <Row key={d.id} onRemove={() => remove(d.id)}>
          <div className="font-medium text-silver-bright">
            {d.file_url ? <a href={d.file_url} target="_blank" rel="noreferrer" className="hover:text-primary">{d.name}</a> : d.name}
          </div>
          {d.description && <div className="text-xs text-silver-dim">{d.description}</div>}
        </Row>
      ))}
    </Card>
  );
}

function NotesCard({ orgId, notes, onChange }: { orgId: string; notes: Note[]; onChange: () => void }) {
  const [body, setBody] = useState("");
  const add = async () => {
    if (!body.trim()) return;
    const { data: u } = await supabase.auth.getUser();
    await supabase.from("organization_notes").insert({
      organization_id: orgId, body: body.trim(), author_id: u.user?.id ?? null,
    });
    setBody("");
    onChange();
  };
  const remove = async (id: string) => { await supabase.from("organization_notes").delete().eq("id", id); onChange(); };
  return (
    <Card title="Internal notes" icon={MessageSquare}>
      <textarea
        value={body} onChange={(e) => setBody(e.target.value)} rows={3}
        placeholder="Add internal context…"
        className="w-full rounded-xl border border-white/10 bg-white/[0.02] p-3 text-sm text-silver-bright outline-none focus:border-primary/50"
      />
      <div className="flex justify-end">
        <button onClick={add} className="rounded-full bg-primary px-4 py-2 text-sm text-[#08111c]">Add note</button>
      </div>
      {notes.length === 0 ? (
        <p className="text-sm text-silver-dim">No notes yet.</p>
      ) : notes.map((n) => (
        <Row key={n.id} onRemove={() => remove(n.id)}>
          <div className="text-sm text-silver-bright whitespace-pre-wrap">{n.body}</div>
          <div className="text-xs text-silver-dim">{formatDateTime(n.created_at)}</div>
        </Row>
      ))}
    </Card>
  );
}

/* ---------- Primitives ---------- */

function Card({ title, icon: Icon, action, children }: {
  title: string; icon?: React.ComponentType<{ className?: string }>; action?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl surface-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="inline-flex items-center gap-2 font-display text-base font-semibold text-silver-bright">
          {Icon && <Icon className="h-4 w-4 text-primary" />} {title}
        </h2>
        {action}
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function AddButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-xs text-silver-dim hover:text-silver-bright">
      <Plus className="h-3 w-3" /> Add
    </button>
  );
}

function Row({ children, onRemove, extra }: { children: React.ReactNode; onRemove?: () => void; extra?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] p-3">
      <div className="min-w-0 flex-1">{children}</div>
      <div className="flex shrink-0 items-center gap-3">
        {extra}
        {onRemove && (
          <button onClick={onRemove} className="text-silver-dim hover:text-rose-400">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <label className="block">
      <div className="mb-1 text-xs uppercase tracking-wider text-silver-dim">{label}</div>
      <input
        type={type} value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
      />
    </label>
  );
}

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <div className="mb-1 text-xs uppercase tracking-wider text-silver-dim">{label}</div>
      <textarea
        value={value} onChange={(e) => onChange(e.target.value)} rows={3}
        className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
      />
    </label>
  );
}

function SelectField({ label, value, onChange, children }: {
  label: string; value: string; onChange: (v: string) => void; children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className="mb-1 text-xs uppercase tracking-wider text-silver-dim">{label}</div>
      <select
        value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50 capitalize"
      >
        {children}
      </select>
    </label>
  );
}

function InvitePortalCard({ orgId }: { orgId: string }) {
  const invite = useServerFn(inviteOrganizationUser);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const submit = async () => {
    if (!email.trim()) return;
    setLoading(true);
    setMsg(null);
    try {
      const result = await invite({
        data: {
          organizationId: orgId,
          email: email.trim(),
          fullName: fullName.trim() || undefined,
          redirectTo: `${window.location.origin}/reset-password`,
        },
      });
      setMsg({
        tone: "ok",
        text: result.existing
          ? "Existing user — password reset link sent."
          : "Invite sent. The user will receive an email to set their password.",
      });
      setEmail("");
      setFullName("");
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Invite failed" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="Portal access" icon={Mail}>
      <p className="text-sm text-silver-dim">
        Invite a contact to this organization's portal. They'll receive a secure link to set their password and access their workspace.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Input label="Email" value={email} onChange={setEmail} />
        <Input label="Full name (optional)" value={fullName} onChange={setFullName} />
      </div>
      {msg && (
        <p
          className={`rounded-md border px-3 py-2 text-xs ${
            msg.tone === "ok"
              ? "border-primary/30 bg-primary/10 text-primary"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          {msg.text}
        </p>
      )}
      <div className="flex justify-end">
        <button
          onClick={submit}
          disabled={loading || !email.trim()}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] disabled:opacity-60"
        >
          <UserPlus className="h-4 w-4" />
          {loading ? "Sending…" : "Send portal invite"}
        </button>
      </div>
    </Card>
  );
}
}
