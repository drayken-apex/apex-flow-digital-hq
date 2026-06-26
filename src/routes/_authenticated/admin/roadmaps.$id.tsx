import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Save, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  ROADMAP_STATUSES, ROADMAP_STATUS_LABEL, ROADMAP_STATUS_TONE,
  ROADMAP_ITEM_STATUSES, ROADMAP_ITEM_STATUS_LABEL, ROADMAP_ITEM_STATUS_TONE,
  type RoadmapStatus, type RoadmapItemStatus,
} from "@/lib/discovery-constants";
import {
  PROJECT_PRIORITIES, PROJECT_PRIORITY_LABEL, PROJECT_TYPES, PROJECT_TYPE_LABEL,
  type ProjectPriority, type ProjectType, formatDateTime,
} from "@/lib/project-constants";

export const Route = createFileRoute("/_authenticated/admin/roadmaps/$id")({
  component: RoadmapDetail,
});

type Roadmap = Database["public"]["Tables"]["roadmaps"]["Row"];
type Item = Database["public"]["Tables"]["roadmap_items"]["Row"];

function RoadmapDetail() {
  const { id } = Route.useParams();
  const [r, setR] = useState<Roadmap | null>(null);
  const [orgName, setOrgName] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [saving, setSaving] = useState(false);
  const [newItem, setNewItem] = useState({
    title: "", description: "", area_of_improvement: "",
    priority: "medium" as ProjectPriority,
    recommended_project_type: "" as ProjectType | "",
    estimated_timeline: "", estimated_investment: "",
  });

  const load = async () => {
    const { data } = await supabase
      .from("roadmaps")
      .select("*, organization:organizations(name)")
      .eq("id", id).single();
    if (data) {
      const { organization, ...rest } = data as Roadmap & { organization: { name: string } | null };
      setR(rest);
      setOrgName(organization?.name ?? "");
    }
    const { data: its } = await supabase.from("roadmap_items").select("*").eq("roadmap_id", id).order("position").order("created_at");
    setItems((its ?? []) as Item[]);
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  if (!r) return <div className="text-silver-dim">Loading…</div>;

  const update = (patch: Partial<Roadmap>) => setR({ ...r, ...patch });

  const save = async () => {
    setSaving(true);
    const { organization: _o, ...payload } = r as Roadmap & { organization?: unknown };
    void _o;
    const { error } = await supabase.from("roadmaps").update(payload).eq("id", id);
    setSaving(false);
    if (!error) load();
  };

  const addItem = async () => {
    if (!newItem.title.trim()) return;
    const { error } = await supabase.from("roadmap_items").insert({
      roadmap_id: r.id,
      organization_id: r.organization_id,
      title: newItem.title,
      description: newItem.description || null,
      area_of_improvement: newItem.area_of_improvement || null,
      priority: newItem.priority,
      recommended_project_type: (newItem.recommended_project_type || null) as ProjectType | null,
      estimated_timeline: newItem.estimated_timeline || null,
      estimated_investment: newItem.estimated_investment || null,
      status: "recommended",
      position: items.length,
    });
    if (!error) {
      setNewItem({ title: "", description: "", area_of_improvement: "", priority: "medium", recommended_project_type: "", estimated_timeline: "", estimated_investment: "" });
      load();
    }
  };

  const updateItem = async (iid: string, patch: Partial<Item>) => {
    await supabase.from("roadmap_items").update(patch).eq("id", iid);
    load();
  };

  const removeItem = async (iid: string) => {
    if (!confirm("Remove roadmap item?")) return;
    await supabase.from("roadmap_items").delete().eq("id", iid);
    load();
  };

  const convert = async (iid: string) => {
    if (!confirm("Convert this roadmap item into a project?")) return;
    const { error } = await supabase.rpc("convert_roadmap_item_to_project", { _item_id: iid });
    if (error) alert(error.message);
    else load();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/roadmaps" className="inline-flex items-center gap-2 text-xs text-silver-dim hover:text-silver-bright">
            <ArrowLeft className="h-3 w-3" /> Back to roadmaps
          </Link>
          <h1 className="mt-2 font-display text-2xl font-semibold text-silver-bright">{r.title}</h1>
          <Link to="/admin/organizations/$id" params={{ id: r.organization_id }} className="text-xs text-primary hover:underline">{orgName}</Link>
        </div>
        <span className={`inline-flex rounded-full px-3 py-1 text-xs ${ROADMAP_STATUS_TONE[r.status]}`}>{ROADMAP_STATUS_LABEL[r.status]}</span>
      </div>

      <section className="rounded-2xl surface-card p-6 space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs uppercase tracking-wider text-silver-dim">Title</span>
            <input value={r.title} onChange={(e) => update({ title: e.target.value })} className={inputCls} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs uppercase tracking-wider text-silver-dim">Status</span>
            <select value={r.status} onChange={(e) => update({ status: e.target.value as RoadmapStatus })} className={inputCls}>
              {ROADMAP_STATUSES.map((s) => <option key={s} value={s} className="bg-[#0b0f14]">{ROADMAP_STATUS_LABEL[s]}</option>)}
            </select>
          </label>
          <label className="block md:col-span-2">
            <span className="mb-1 block text-xs uppercase tracking-wider text-silver-dim">Summary</span>
            <textarea value={r.summary ?? ""} onChange={(e) => update({ summary: e.target.value })} rows={3} className={inputCls} />
          </label>
        </div>
        <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] disabled:opacity-60">
          <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}
        </button>
        {r.approved_at && <div className="text-xs text-silver-dim">Approved {formatDateTime(r.approved_at)}</div>}
      </section>

      <section className="rounded-2xl surface-card p-6">
        <h2 className="mb-4 font-display text-lg text-silver-bright">Roadmap items</h2>

        <div className="grid gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 md:grid-cols-2">
          <input value={newItem.title} onChange={(e) => setNewItem({ ...newItem, title: e.target.value })} placeholder="Item title" className={inputCls} />
          <input value={newItem.area_of_improvement} onChange={(e) => setNewItem({ ...newItem, area_of_improvement: e.target.value })} placeholder="Area of improvement" className={inputCls} />
          <textarea value={newItem.description} onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} placeholder="Description" rows={2} className={`${inputCls} md:col-span-2`} />
          <select value={newItem.priority} onChange={(e) => setNewItem({ ...newItem, priority: e.target.value as ProjectPriority })} className={inputCls}>
            {PROJECT_PRIORITIES.map((p) => <option key={p} value={p} className="bg-[#0b0f14]">{PROJECT_PRIORITY_LABEL[p]}</option>)}
          </select>
          <select value={newItem.recommended_project_type} onChange={(e) => setNewItem({ ...newItem, recommended_project_type: e.target.value as ProjectType | "" })} className={inputCls}>
            <option value="" className="bg-[#0b0f14]">— Project type —</option>
            {PROJECT_TYPES.map((p) => <option key={p} value={p} className="bg-[#0b0f14]">{PROJECT_TYPE_LABEL[p]}</option>)}
          </select>
          <input value={newItem.estimated_timeline} onChange={(e) => setNewItem({ ...newItem, estimated_timeline: e.target.value })} placeholder="Estimated timeline (e.g. 4–6 weeks)" className={inputCls} />
          <input value={newItem.estimated_investment} onChange={(e) => setNewItem({ ...newItem, estimated_investment: e.target.value })} placeholder="Estimated investment (e.g. $8k–$12k)" className={inputCls} />
          <button onClick={addItem} className="md:col-span-2 inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c]">
            <Plus className="h-4 w-4" /> Add item
          </button>
        </div>

        <ul className="mt-4 space-y-2">
          {items.map((it) => (
            <li key={it.id} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-silver-bright">{it.title}</div>
                  {it.description && <div className="mt-1 text-xs text-silver-dim">{it.description}</div>}
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-silver-dim">
                    {it.area_of_improvement && <span>Area: {it.area_of_improvement}</span>}
                    {it.recommended_project_type && <span>Type: {PROJECT_TYPE_LABEL[it.recommended_project_type]}</span>}
                    {it.estimated_timeline && <span>Timeline: {it.estimated_timeline}</span>}
                    {it.estimated_investment && <span>Investment: {it.estimated_investment}</span>}
                    <span>Priority: {PROJECT_PRIORITY_LABEL[it.priority]}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs ${ROADMAP_ITEM_STATUS_TONE[it.status]}`}>{ROADMAP_ITEM_STATUS_LABEL[it.status]}</span>
                  <select value={it.status} onChange={(e) => updateItem(it.id, { status: e.target.value as RoadmapItemStatus })} className="rounded-full border border-white/10 bg-white/[0.02] px-2 py-1 text-xs text-silver-bright">
                    {ROADMAP_ITEM_STATUSES.map((s) => <option key={s} value={s} className="bg-[#0b0f14]">{ROADMAP_ITEM_STATUS_LABEL[s]}</option>)}
                  </select>
                  {it.status === "approved" && !it.converted_project_id && (
                    <button onClick={() => convert(it.id)} className="rounded-full bg-primary/90 px-3 py-1 text-xs font-medium text-[#08111c]">Convert to project</button>
                  )}
                  {it.converted_project_id && (
                    <Link to="/admin/projects/$id" params={{ id: it.converted_project_id }} className="text-xs text-primary hover:underline">View project →</Link>
                  )}
                  <button onClick={() => removeItem(it.id)} className="text-silver-dim hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </li>
          ))}
          {items.length === 0 && <li className="text-sm text-silver-dim">No roadmap items yet.</li>}
        </ul>
      </section>
    </div>
  );
}

const inputCls = "w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50";
