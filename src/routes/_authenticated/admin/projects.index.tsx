import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { FolderKanban, Plus, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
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
  type ProjectStatus,
  type ProjectType,
  type ProjectPriority,
} from "@/lib/project-constants";
import { FLOW_PILLARS, PILLAR_LABEL, type FlowPillar } from "@/lib/org-constants";

export const Route = createFileRoute("/_authenticated/admin/projects/")({
  component: AdminProjectsIndex,
});

type Row = {
  id: string;
  name: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  project_type: ProjectType;
  flow_pillar: FlowPillar | null;
  target_date: string | null;
  organization_id: string;
  updated_at: string;
  organizations?: { name: string } | null;
};

type Org = { id: string; name: string };

function AdminProjectsIndex() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Row[]>([]);
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<ProjectStatus | "all">("all");
  const [pillar, setPillar] = useState<FlowPillar | "all">("all");
  const [type, setType] = useState<ProjectType | "all">("all");
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [draft, setDraft] = useState<{ name: string; organization_id: string; project_type: ProjectType; priority: ProjectPriority }>({
    name: "",
    organization_id: "",
    project_type: "other",
    priority: "medium",
  });

  const load = async () => {
    const { data } = await supabase
      .from("organization_projects")
      .select("id, name, status, priority, project_type, flow_pillar, target_date, organization_id, updated_at, organizations(name)")
      .order("updated_at", { ascending: false });
    setRows((data ?? []) as unknown as Row[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
    supabase.from("organizations").select("id, name").order("name").then(({ data }) => setOrgs((data ?? []) as Org[]));
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (status !== "all" && r.status !== status) return false;
      if (pillar !== "all" && r.flow_pillar !== pillar) return false;
      if (type !== "all" && r.project_type !== type) return false;
      if (term && !r.name.toLowerCase().includes(term) && !r.organizations?.name?.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [rows, q, status, pillar, type]);

  const create = async () => {
    if (!draft.name.trim() || !draft.organization_id) return;
    setCreating(true);
    const { data, error } = await supabase
      .from("organization_projects")
      .insert({
        name: draft.name.trim(),
        organization_id: draft.organization_id,
        project_type: draft.project_type,
        priority: draft.priority,
        status: "planned",
      })
      .select("id")
      .single();
    setCreating(false);
    if (!error && data) navigate({ to: "/admin/projects/$id", params: { id: data.id } });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-silver-bright">Projects</h1>
          <p className="text-sm text-silver-dim">Delivery pipeline across every organization.</p>
        </div>
        <button
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" /> New project
        </button>
      </div>

      {showCreate && (
        <div className="rounded-2xl surface-card p-5 grid gap-3 sm:grid-cols-2">
          <Field label="Name">
            <input className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </Field>
          <Field label="Organization">
            <select className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" value={draft.organization_id} onChange={(e) => setDraft({ ...draft, organization_id: e.target.value })}>
              <option value="" className="bg-[#0b0f14]">Select organization…</option>
              {orgs.map((o) => <option key={o.id} value={o.id} className="bg-[#0b0f14]">{o.name}</option>)}
            </select>
          </Field>
          <Field label="Type">
            <select className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" value={draft.project_type} onChange={(e) => setDraft({ ...draft, project_type: e.target.value as ProjectType })}>
              {PROJECT_TYPES.map((t) => <option key={t} value={t} className="bg-[#0b0f14]">{PROJECT_TYPE_LABEL[t]}</option>)}
            </select>
          </Field>
          <Field label="Priority">
            <select className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: e.target.value as ProjectPriority })}>
              {PROJECT_PRIORITIES.map((p) => <option key={p} value={p} className="bg-[#0b0f14]">{PROJECT_PRIORITY_LABEL[p]}</option>)}
            </select>
          </Field>
          <div className="sm:col-span-2 flex justify-end">
            <button onClick={create} disabled={creating} className="rounded-full bg-primary px-4 py-2 text-sm text-[#08111c] disabled:opacity-60">
              Create project
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-dim" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search projects or organizations…" className="w-full rounded-full border border-white/10 bg-white/[0.02] py-2 pl-10 pr-4 text-sm text-silver-bright outline-none focus:border-primary/50" />
        </div>
        <FilterSelect value={status} onChange={(v) => setStatus(v as ProjectStatus | "all")} label="Status">
          <option value="all" className="bg-[#0b0f14]">All statuses</option>
          {PROJECT_STATUSES.map((s) => <option key={s} value={s} className="bg-[#0b0f14]">{PROJECT_STATUS_LABEL[s]}</option>)}
        </FilterSelect>
        <FilterSelect value={pillar} onChange={(v) => setPillar(v as FlowPillar | "all")} label="Pillar">
          <option value="all" className="bg-[#0b0f14]">All pillars</option>
          {FLOW_PILLARS.map((p) => <option key={p} value={p} className="bg-[#0b0f14]">{PILLAR_LABEL[p]}</option>)}
        </FilterSelect>
        <FilterSelect value={type} onChange={(v) => setType(v as ProjectType | "all")} label="Type">
          <option value="all" className="bg-[#0b0f14]">All types</option>
          {PROJECT_TYPES.map((t) => <option key={t} value={t} className="bg-[#0b0f14]">{PROJECT_TYPE_LABEL[t]}</option>)}
        </FilterSelect>
      </div>

      <div className="rounded-2xl surface-card overflow-hidden">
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
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-silver-dim">Loading…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-12 text-center text-silver-dim">
                <FolderKanban className="mx-auto mb-2 h-6 w-6 opacity-50" />No projects yet.
              </td></tr>
            ) : filtered.map((r) => (
              <tr key={r.id} className="border-t border-white/[0.04] hover:bg-white/[0.02]">
                <td className="px-4 py-3">
                  <Link to="/admin/projects/$id" params={{ id: r.id }} className="text-silver-bright hover:text-primary">{r.name}</Link>
                </td>
                <td className="px-4 py-3 text-silver-dim">{r.organizations?.name ?? "—"}</td>
                <td className="px-4 py-3 text-silver-dim">{PROJECT_TYPE_LABEL[r.project_type]}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs ${PRIORITY_TONE[r.priority]}`}>{PROJECT_PRIORITY_LABEL[r.priority]}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs ${PROJECT_STATUS_TONE[r.status]}`}>{PROJECT_STATUS_LABEL[r.status]}</span>
                </td>
                <td className="px-4 py-3 text-silver-dim">{formatDate(r.target_date)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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

function FilterSelect({ value, onChange, label, children }: { value: string; onChange: (v: string) => void; label: string; children: React.ReactNode }) {
  return (
    <label className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.02] px-3 py-1.5 text-xs text-silver-dim">
      <span className="uppercase tracking-wider">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="bg-transparent text-sm text-silver-bright outline-none">
        {children}
      </select>
    </label>
  );
}
