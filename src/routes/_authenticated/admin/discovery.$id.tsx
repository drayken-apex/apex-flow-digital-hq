import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Save, Trash2, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getInternalNotes, setInternalNotes } from "@/lib/internal-notes";
import type { Database } from "@/integrations/supabase/types";
import {
  DISCOVERY_STATUSES, DISCOVERY_STATUS_LABEL, DISCOVERY_STATUS_TONE,
  BUDGET_RANGES, BUDGET_RANGE_LABEL,
  TIMELINE_PREFERENCES, TIMELINE_PREFERENCE_LABEL,
  RELATIONSHIP_PREFERENCES, RELATIONSHIP_PREFERENCE_LABEL,
  ROADMAP_STATUS_LABEL, ROADMAP_STATUS_TONE,
  RECOMMENDATION_STATUSES, RECOMMENDATION_STATUS_LABEL,
  type DiscoveryStatus, type BudgetRange, type TimelinePreference, type RelationshipPreference,
  type RecommendationStatus,
} from "@/lib/discovery-constants";
import { FLOW_PILLARS, PILLAR_LABEL, type FlowPillar } from "@/lib/org-constants";
import { PROJECT_PRIORITIES, PROJECT_PRIORITY_LABEL, type ProjectPriority, formatDateTime } from "@/lib/project-constants";

export const Route = createFileRoute("/_authenticated/admin/discovery/$id")({
  component: DiscoveryDetail,
});

type Discovery = Database["public"]["Tables"]["discoveries"]["Row"];
type Roadmap = Database["public"]["Tables"]["roadmaps"]["Row"];
type Rec = Database["public"]["Tables"]["recommendations"]["Row"];

function DiscoveryDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [d, setD] = useState<Discovery | null>(null);
  const [orgName, setOrgName] = useState("");
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);
  const [recs, setRecs] = useState<Rec[]>([]);
  const [saving, setSaving] = useState(false);
  const [internalNotes, setInternalNotesState] = useState("");
  const [newRec, setNewRec] = useState({ title: "", summary: "", reason: "", area_of_improvement: "", priority: "medium" as ProjectPriority });

  const load = async () => {
    const { data } = await supabase
      .from("discoveries")
      .select("id, organization_id, status, scheduled_at, completed_at, assigned_employee_id, flow_pillar, goals, challenges, current_technology, areas_of_improvement, budget_range, timeline_preference, relationship_preference, summary, created_by, created_at, updated_at, organization:organizations(name)")
      .eq("id", id)
      .single();
    if (data) {
      const { organization, ...rest } = data as Discovery & { organization: { name: string } | null };
      setD(rest);
      setOrgName(organization?.name ?? "");
    }
    const { data: rm } = await supabase.from("roadmaps").select("*").eq("discovery_id", id).order("created_at", { ascending: false });
    setRoadmaps((rm ?? []) as Roadmap[]);
    const { data: rc } = await supabase.from("recommendations").select("id, organization_id, discovery_id, roadmap_id, area_of_improvement, title, summary, reason, priority, status, converted_project_id, created_by, created_at, updated_at").eq("discovery_id", id).order("created_at", { ascending: false });
    setRecs((rc ?? []) as unknown as Rec[]);
    setInternalNotesState(await getInternalNotes("discoveries", id));
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  if (!d) return <div className="text-silver-dim">Loading…</div>;

  const update = (patch: Partial<Discovery>) => setD({ ...d, ...patch });

  const save = async () => {
    setSaving(true);
    const { organization: _o, internal_notes: _n, ...payload } = d as Discovery & { organization?: unknown };
    void _o; void _n;
    const { error } = await supabase.from("discoveries").update(payload).eq("id", id);
    setSaving(false);
    if (!error) load();
  };

  const createRoadmap = async () => {
    const { data, error } = await supabase
      .from("roadmaps")
      .insert({ organization_id: d.organization_id, discovery_id: d.id, title: `${orgName} roadmap`, summary: d.summary, status: "draft" })
      .select("id").single();
    if (!error && data) navigate({ to: "/admin/roadmaps/$id", params: { id: data.id } });
  };

  const addRec = async () => {
    if (!newRec.title.trim()) return;
    const { error } = await supabase.from("recommendations").insert({
      organization_id: d.organization_id,
      discovery_id: d.id,
      title: newRec.title,
      summary: newRec.summary || null,
      reason: newRec.reason || null,
      area_of_improvement: newRec.area_of_improvement || null,
      priority: newRec.priority,
      status: "draft",
    });
    if (!error) {
      setNewRec({ title: "", summary: "", reason: "", area_of_improvement: "", priority: "medium" });
      load();
    }
  };

  const updateRec = async (recId: string, patch: Partial<Rec>) => {
    await supabase.from("recommendations").update(patch).eq("id", recId);
    load();
  };

  const deleteRec = async (recId: string) => {
    if (!confirm("Delete recommendation?")) return;
    await supabase.from("recommendations").delete().eq("id", recId);
    load();
  };

  const convertRec = async (recId: string) => {
    if (!confirm("Convert this recommendation into a project?")) return;
    const { error } = await supabase.rpc("convert_recommendation_to_project", { _recommendation_id: recId });
    if (error) alert(error.message);
    else load();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/discovery" className="inline-flex items-center gap-2 text-xs text-silver-dim hover:text-silver-bright">
            <ArrowLeft className="h-3 w-3" /> Back to discovery
          </Link>
          <h1 className="mt-2 font-display text-2xl font-semibold text-silver-bright">Discovery — {orgName}</h1>
          <Link to="/admin/organizations/$id" params={{ id: d.organization_id }} className="text-xs text-primary hover:underline">
            Open organization profile
          </Link>
        </div>
        <span className={`inline-flex rounded-full px-3 py-1 text-xs ${DISCOVERY_STATUS_TONE[d.status]}`}>
          {DISCOVERY_STATUS_LABEL[d.status]}
        </span>
      </div>

      <Card title="Discovery details">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Status">
            <Select value={d.status} onChange={(v) => update({ status: v as DiscoveryStatus })} options={DISCOVERY_STATUSES.map((s) => [s, DISCOVERY_STATUS_LABEL[s]])} />
          </Field>
          <Field label="Flow Pillar">
            <Select value={d.flow_pillar ?? ""} onChange={(v) => update({ flow_pillar: (v || null) as FlowPillar | null })} options={[["", "—"], ...FLOW_PILLARS.map((p) => [p, PILLAR_LABEL[p]] as [string, string])]} />
          </Field>
          <Field label="Scheduled at">
            <input type="datetime-local" value={toInput(d.scheduled_at)} onChange={(e) => update({ scheduled_at: e.target.value ? new Date(e.target.value).toISOString() : null })} className={inputCls} />
          </Field>
          <Field label="Completed at">
            <input type="datetime-local" value={toInput(d.completed_at)} onChange={(e) => update({ completed_at: e.target.value ? new Date(e.target.value).toISOString() : null })} className={inputCls} />
          </Field>
          <Field label="Budget range">
            <Select value={d.budget_range ?? ""} onChange={(v) => update({ budget_range: (v || null) as BudgetRange | null })} options={[["", "—"], ...BUDGET_RANGES.map((b) => [b, BUDGET_RANGE_LABEL[b]] as [string, string])]} />
          </Field>
          <Field label="Timeline preference">
            <Select value={d.timeline_preference ?? ""} onChange={(v) => update({ timeline_preference: (v || null) as TimelinePreference | null })} options={[["", "—"], ...TIMELINE_PREFERENCES.map((t) => [t, TIMELINE_PREFERENCE_LABEL[t]] as [string, string])]} />
          </Field>
          <Field label="Relationship preference">
            <Select value={d.relationship_preference ?? ""} onChange={(v) => update({ relationship_preference: (v || null) as RelationshipPreference | null })} options={[["", "—"], ...RELATIONSHIP_PREFERENCES.map((r) => [r, RELATIONSHIP_PREFERENCE_LABEL[r]] as [string, string])]} />
          </Field>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Field label="Organization goals"><Textarea value={d.goals ?? ""} onChange={(v) => update({ goals: v })} /></Field>
          <Field label="Current challenges"><Textarea value={d.challenges ?? ""} onChange={(v) => update({ challenges: v })} /></Field>
          <Field label="Current technology"><Textarea value={d.current_technology ?? ""} onChange={(v) => update({ current_technology: v })} /></Field>
          <Field label="Areas of improvement"><Textarea value={d.areas_of_improvement ?? ""} onChange={(v) => update({ areas_of_improvement: v })} /></Field>
          <Field label="Summary (visible to client)"><Textarea value={d.summary ?? ""} onChange={(v) => update({ summary: v })} /></Field>
          <Field label="Internal notes (staff only)"><Textarea value={internalNotes} onChange={(v) => { setInternalNotesState(v); void setInternalNotes("discoveries", id, v); }} /></Field>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] disabled:opacity-60">
            <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}
          </button>
          {d.status === "completed" && (
            <button onClick={createRoadmap} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-silver-bright hover:bg-white/[0.04]">
              <Plus className="h-4 w-4" /> Generate roadmap
            </button>
          )}
        </div>
      </Card>

      <Card title="Roadmaps from this discovery">
        {roadmaps.length === 0 ? (
          <div className="text-sm text-silver-dim">No roadmaps yet.</div>
        ) : (
          <ul className="space-y-2">
            {roadmaps.map((r) => (
              <li key={r.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                <div>
                  <Link to="/admin/roadmaps/$id" params={{ id: r.id }} className="text-silver-bright hover:text-primary">{r.title}</Link>
                  <div className="text-xs text-silver-dim">Created {formatDateTime(r.created_at)}</div>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs ${ROADMAP_STATUS_TONE[r.status]}`}>{ROADMAP_STATUS_LABEL[r.status]}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Recommendations">
        <div className="grid gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 md:grid-cols-2">
          <input value={newRec.title} onChange={(e) => setNewRec({ ...newRec, title: e.target.value })} placeholder="Recommendation title" className={inputCls} />
          <input value={newRec.area_of_improvement} onChange={(e) => setNewRec({ ...newRec, area_of_improvement: e.target.value })} placeholder="Area of improvement" className={inputCls} />
          <textarea value={newRec.summary} onChange={(e) => setNewRec({ ...newRec, summary: e.target.value })} placeholder="Summary" className={`${inputCls} md:col-span-2`} rows={2} />
          <textarea value={newRec.reason} onChange={(e) => setNewRec({ ...newRec, reason: e.target.value })} placeholder="Why we recommend this" className={`${inputCls} md:col-span-2`} rows={2} />
          <Select value={newRec.priority} onChange={(v) => setNewRec({ ...newRec, priority: v as ProjectPriority })} options={PROJECT_PRIORITIES.map((p) => [p, PROJECT_PRIORITY_LABEL[p]])} />
          <button onClick={addRec} className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c]">
            <Plus className="h-4 w-4" /> Add recommendation
          </button>
        </div>
        <ul className="mt-4 space-y-2">
          {recs.map((r) => (
            <li key={r.id} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-silver-bright">{r.title}</div>
                  {r.summary && <div className="mt-1 text-xs text-silver-dim">{r.summary}</div>}
                  {r.reason && <div className="mt-1 text-xs text-silver-dim italic">Why: {r.reason}</div>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select value={r.status} onChange={(e) => updateRec(r.id, { status: e.target.value as RecommendationStatus })} className="rounded-full border border-white/10 bg-white/[0.02] px-2 py-1 text-xs text-silver-bright">
                    {RECOMMENDATION_STATUSES.map((s) => <option key={s} value={s} className="bg-[#0b0f14]">{RECOMMENDATION_STATUS_LABEL[s]}</option>)}
                  </select>
                  {r.status === "approved" && !r.converted_project_id && (
                    <button onClick={() => convertRec(r.id)} className="rounded-full bg-primary/90 px-3 py-1 text-xs font-medium text-[#08111c]">Convert to project</button>
                  )}
                  {r.converted_project_id && (
                    <Link to="/admin/projects/$id" params={{ id: r.converted_project_id }} className="text-xs text-primary hover:underline">View project →</Link>
                  )}
                  <button onClick={() => deleteRec(r.id)} className="text-silver-dim hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </li>
          ))}
          {recs.length === 0 && <li className="text-sm text-silver-dim">No recommendations yet.</li>}
        </ul>
      </Card>
    </div>
  );
}

const inputCls = "w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl surface-card p-6">
      <h2 className="mb-4 font-display text-lg text-silver-bright">{title}</h2>
      {children}
    </section>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs uppercase tracking-wider text-silver-dim">{label}</span>
      {children}
    </label>
  );
}
function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
      {options.map(([v, l]) => <option key={v} value={v} className="bg-[#0b0f14]">{l}</option>)}
    </select>
  );
}
function Textarea({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} className={inputCls} />;
}
function toInput(s: string | null) {
  if (!s) return "";
  const d = new Date(s);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
