import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Save, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getInternalNotes, setInternalNotes } from "@/lib/internal-notes";
import {
  CAPABILITY_CATEGORIES,
  CATEGORY_LABEL,
  PRICING_TYPES,
  PRICING_TYPE_LABEL,
  type CapabilityCategory,
  type PricingType,
} from "@/lib/capability-constants";
import { FLOW_PILLARS, PILLAR_LABEL, type FlowPillar } from "@/lib/org-constants";

export const Route = createFileRoute("/_authenticated/admin/capabilities/$id")({
  component: CapabilityDetail,
});

type Capability = {
  id: string;
  name: string;
  slug: string;
  category: CapabilityCategory;
  short_description: string | null;
  full_description: string | null;
  recommended_pillar_min: FlowPillar | null;
  is_active: boolean;
  is_public_preview: boolean;
  build_transfer_available: boolean;
  build_relationship_available: boolean;
  display_order: number;
};

type Pricing = {
  id: string;
  capability_id: string;
  pricing_type: PricingType;
  starting_price: number | null;
  monthly_price: number | null;
  setup_price: number | null;
  custom_required: boolean;
  build_transfer_available: boolean;
  build_relationship_available: boolean;
  notes: string | null;
};


function CapabilityDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [cap, setCap] = useState<Capability | null>(null);
  const [pricing, setPricing] = useState<Pricing | null>(null);
  const [internalNotes, setInternalNotesState] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const { data } = await supabase.from("capabilities").select("*").eq("id", id).maybeSingle();
    setCap(data as Capability);
    const { data: p } = await supabase
      .from("capability_pricing")
      .select("id, capability_id, pricing_type, starting_price, monthly_price, setup_price, custom_required, build_transfer_available, build_relationship_available, notes, created_at, updated_at")
      .eq("capability_id", id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    setPricing(p as Pricing | null);
    const pricingId = (p as Pricing | null)?.id;
    setInternalNotesState(pricingId ? await getInternalNotes("capability_pricing", pricingId) : "");
  };

  useEffect(() => { void load(); }, [id]);

  const saveCap = async () => {
    if (!cap) return;
    setSaving(true);
    await supabase.from("capabilities").update({
      name: cap.name, slug: cap.slug, category: cap.category,
      short_description: cap.short_description, full_description: cap.full_description,
      recommended_pillar_min: cap.recommended_pillar_min, is_active: cap.is_active,
      is_public_preview: cap.is_public_preview, build_transfer_available: cap.build_transfer_available,
      build_relationship_available: cap.build_relationship_available, display_order: cap.display_order,
    }).eq("id", id);
    setSaving(false);
  };

  const upsertPricing = async (patch: Partial<Pricing>) => {
    if (pricing) {
      const { data } = await supabase.from("capability_pricing").update(patch).eq("id", pricing.id).select("id, capability_id, pricing_type, starting_price, monthly_price, setup_price, custom_required, build_transfer_available, build_relationship_available, notes, created_at, updated_at").single();
      if (data) setPricing(data as Pricing);
    } else {
      const { data } = await supabase.from("capability_pricing").insert({ capability_id: id, pricing_type: "custom", ...patch }).select("id, capability_id, pricing_type, starting_price, monthly_price, setup_price, custom_required, build_transfer_available, build_relationship_available, notes, created_at, updated_at").single();
      if (data) setPricing(data as Pricing);
    }
  };

  const remove = async () => {
    if (!confirm("Delete this capability?")) return;
    await supabase.from("capabilities").delete().eq("id", id);
    navigate({ to: "/admin/capabilities" });
  };

  if (!cap) return <div className="text-silver-dim">Loading…</div>;

  return (
    <div className="space-y-6">
      <Link to="/admin/capabilities" className="inline-flex items-center gap-2 text-sm text-silver-dim hover:text-silver-bright">
        <ArrowLeft className="h-4 w-4" /> Back to capabilities
      </Link>

      <div className="rounded-2xl surface-card p-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-display text-2xl font-semibold text-silver-bright">{cap.name}</h1>
          <div className="flex gap-2">
            <button onClick={saveCap} disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] hover:bg-primary/90 disabled:opacity-60">
              <Save className="h-4 w-4" /> Save
            </button>
            <button onClick={remove} className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 px-4 py-2 text-sm text-rose-300 hover:bg-rose-500/10">
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Name"><Input value={cap.name} onChange={(v) => setCap({ ...cap, name: v })} /></Field>
          <Field label="Slug"><Input value={cap.slug} onChange={(v) => setCap({ ...cap, slug: v })} /></Field>
          <Field label="Category">
            <Select value={cap.category} onChange={(v) => setCap({ ...cap, category: v as CapabilityCategory })}>
              {CAPABILITY_CATEGORIES.map((c) => <option key={c} value={c} className="bg-[#0b0f14]">{CATEGORY_LABEL[c]}</option>)}
            </Select>
          </Field>
          <Field label="Recommended Pillar (min)">
            <Select value={cap.recommended_pillar_min ?? ""} onChange={(v) => setCap({ ...cap, recommended_pillar_min: (v || null) as FlowPillar | null })}>
              <option value="" className="bg-[#0b0f14]">—</option>
              {FLOW_PILLARS.map((p) => <option key={p} value={p} className="bg-[#0b0f14]">{PILLAR_LABEL[p]}</option>)}
            </Select>
          </Field>
          <Field label="Display order"><Input type="number" value={String(cap.display_order)} onChange={(v) => setCap({ ...cap, display_order: parseInt(v) || 0 })} /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Active" value={cap.is_active} onChange={(v) => setCap({ ...cap, is_active: v })} />
            <Toggle label="Public preview" value={cap.is_public_preview} onChange={(v) => setCap({ ...cap, is_public_preview: v })} />
            <Toggle label="Build & Transfer" value={cap.build_transfer_available} onChange={(v) => setCap({ ...cap, build_transfer_available: v })} />
            <Toggle label="Build & Relationship" value={cap.build_relationship_available} onChange={(v) => setCap({ ...cap, build_relationship_available: v })} />
          </div>
        </div>
        <Field label="Short description"><Textarea value={cap.short_description ?? ""} onChange={(v) => setCap({ ...cap, short_description: v })} rows={2} /></Field>
        <Field label="Full description"><Textarea value={cap.full_description ?? ""} onChange={(v) => setCap({ ...cap, full_description: v })} rows={5} /></Field>
      </div>

      <div className="rounded-2xl surface-card p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-silver-bright">Pricing</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Pricing type">
            <Select value={pricing?.pricing_type ?? "custom"} onChange={(v) => upsertPricing({ pricing_type: v as PricingType })}>
              {PRICING_TYPES.map((t) => <option key={t} value={t} className="bg-[#0b0f14]">{PRICING_TYPE_LABEL[t]}</option>)}
            </Select>
          </Field>
          <Field label="Starting price ($)"><Input type="number" value={pricing?.starting_price?.toString() ?? ""} onChange={(v) => upsertPricing({ starting_price: v ? Number(v) : null })} /></Field>
          <Field label="Monthly price ($)"><Input type="number" value={pricing?.monthly_price?.toString() ?? ""} onChange={(v) => upsertPricing({ monthly_price: v ? Number(v) : null })} /></Field>
          <Field label="Setup price ($)"><Input type="number" value={pricing?.setup_price?.toString() ?? ""} onChange={(v) => upsertPricing({ setup_price: v ? Number(v) : null })} /></Field>
          <div className="grid grid-cols-2 gap-2 md:col-span-2">
            <Toggle label="Custom required" value={!!pricing?.custom_required} onChange={(v) => upsertPricing({ custom_required: v })} />
            <Toggle label="Build & Transfer (pricing)" value={!!pricing?.build_transfer_available} onChange={(v) => upsertPricing({ build_transfer_available: v })} />
            <Toggle label="Build & Relationship (pricing)" value={!!pricing?.build_relationship_available} onChange={(v) => upsertPricing({ build_relationship_available: v })} />
          </div>
        </div>
        <Field label="Notes (visible to org)"><Textarea value={pricing?.notes ?? ""} onChange={(v) => upsertPricing({ notes: v })} rows={3} /></Field>
        <Field label="Internal notes (staff only)"><Textarea value={internalNotes} onChange={(v) => { setInternalNotesState(v); if (pricing) void setInternalNotes("capability_pricing", pricing.id, v); }} rows={3} /></Field>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="mb-1 text-xs uppercase tracking-wider text-silver-dim">{label}</div>
      {children}
    </label>
  );
}
function Input(props: { value: string; onChange: (v: string) => void; type?: string }) {
  return <input type={props.type ?? "text"} value={props.value} onChange={(e) => props.onChange(e.target.value)} className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" />;
}
function Textarea(props: { value: string; onChange: (v: string) => void; rows?: number }) {
  return <textarea rows={props.rows ?? 3} value={props.value} onChange={(e) => props.onChange(e.target.value)} className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" />;
}
function Select(props: { value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return <select value={props.value} onChange={(e) => props.onChange(e.target.value)} className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50">{props.children}</select>;
}
function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}
