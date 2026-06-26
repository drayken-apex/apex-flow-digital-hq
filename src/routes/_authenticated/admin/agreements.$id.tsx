import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Save, Plus, Trash2, Send, CheckCircle2, XCircle, Ban } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  AGREEMENT_STATUSES, AGREEMENT_STATUS_LABEL, AGREEMENT_STATUS_TONE,
  AGREEMENT_TYPES, AGREEMENT_TYPE_LABEL, RELATIONSHIP_MODELS, RELATIONSHIP_MODEL_LABEL,
  formatMoney, formatDate, type AgreementStatus, type AgreementType, type RelationshipModel,
} from "@/lib/billing-constants";

export const Route = createFileRoute("/_authenticated/admin/agreements/$id")({
  component: AgreementDetail,
});

type Agreement = Database["public"]["Tables"]["agreements"]["Row"];
type Item = Database["public"]["Tables"]["agreement_items"]["Row"];
type Sig = Database["public"]["Tables"]["agreement_signatures"]["Row"];
type Ev = Database["public"]["Tables"]["agreement_events"]["Row"];

function AgreementDetail() {
  const { id } = Route.useParams();
  const [a, setA] = useState<Agreement | null>(null);
  const [orgName, setOrgName] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [sigs, setSigs] = useState<Sig[]>([]);
  const [evs, setEvs] = useState<Ev[]>([]);
  const [newItem, setNewItem] = useState({ name: "", description: "", quantity: 1, unit_amount: 0 });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const { data } = await supabase.from("agreements")
      .select("*, organization:organizations(name)").eq("id", id).single();
    if (data) {
      const { organization, ...rest } = data as Agreement & { organization: { name: string } | null };
      setA(rest); setOrgName(organization?.name ?? "");
    }
    const { data: its } = await supabase.from("agreement_items").select("*").eq("agreement_id", id).order("position").order("created_at");
    setItems((its ?? []) as Item[]);
    const { data: ss } = await supabase.from("agreement_signatures").select("*").eq("agreement_id", id).order("signed_at", { ascending: false });
    setSigs((ss ?? []) as Sig[]);
    const { data: ev } = await supabase.from("agreement_events").select("*").eq("agreement_id", id).order("created_at", { ascending: false }).limit(50);
    setEvs((ev ?? []) as Ev[]);
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  if (!a) return <div className="text-silver-dim">Loading…</div>;
  const update = (patch: Partial<Agreement>) => setA({ ...a, ...patch });

  const save = async () => {
    setSaving(true);
    const { id: _id, created_at: _c, updated_at: _u, ...payload } = a;
    void _id; void _c; void _u;
    const total = items.reduce((s, i) => s + Number(i.total_amount ?? 0), 0);
    const { error } = await supabase.from("agreements").update({ ...payload, total_amount: total }).eq("id", id);
    setSaving(false);
    if (!error) load();
  };

  const setStatus = async (status: AgreementStatus) => {
    const { error } = await supabase.from("agreements").update({ status }).eq("id", id);
    if (error) alert(error.message); else load();
  };

  const addItem = async () => {
    if (!newItem.name.trim()) return;
    await supabase.from("agreement_items").insert({
      agreement_id: id, name: newItem.name, description: newItem.description || null,
      quantity: newItem.quantity, unit_amount: newItem.unit_amount, position: items.length,
    });
    setNewItem({ name: "", description: "", quantity: 1, unit_amount: 0 });
    load();
  };
  const removeItem = async (iid: string) => { await supabase.from("agreement_items").delete().eq("id", iid); load(); };

  const total = items.reduce((s, i) => s + Number(i.total_amount ?? 0), 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/agreements" className="inline-flex items-center gap-2 text-xs text-silver-dim hover:text-silver-bright">
            <ArrowLeft className="h-3 w-3" /> Back to agreements
          </Link>
          <h1 className="mt-2 font-display text-2xl font-semibold text-silver-bright">{a.title}</h1>
          <div className="text-xs text-silver-dim">{orgName} · {AGREEMENT_TYPE_LABEL[a.agreement_type]} · {formatDate(a.created_at)}</div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs ${AGREEMENT_STATUS_TONE[a.status]}`}>{AGREEMENT_STATUS_LABEL[a.status]}</span>
          {a.status === "draft" && <button onClick={() => setStatus("sent")} className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-[#08111c]"><Send className="h-3 w-3" /> Send</button>}
          {(a.status === "sent" || a.status === "viewed") && (
            <>
              <button onClick={() => setStatus("accepted")} className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1.5 text-xs text-emerald-300"><CheckCircle2 className="h-3 w-3" /> Mark accepted</button>
              <button onClick={() => setStatus("declined")} className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-3 py-1.5 text-xs text-rose-300"><XCircle className="h-3 w-3" /> Mark declined</button>
            </>
          )}
          {a.status !== "cancelled" && a.status !== "accepted" && (
            <button onClick={() => setStatus("cancelled")} className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-xs text-silver-dim"><Ban className="h-3 w-3" /> Cancel</button>
          )}
        </div>
      </div>

      <section className="rounded-2xl surface-card p-6 grid gap-4 md:grid-cols-2">
        <Field label="Title"><input value={a.title} onChange={(e) => update({ title: e.target.value })} className={inputCls} /></Field>
        <Field label="Type">
          <select value={a.agreement_type} onChange={(e) => update({ agreement_type: e.target.value as AgreementType })} className={inputCls}>
            {AGREEMENT_TYPES.map((t) => <option key={t} value={t} className="bg-[#0b0f14]">{AGREEMENT_TYPE_LABEL[t]}</option>)}
          </select>
        </Field>
        <Field label="Relationship model">
          <select value={a.relationship_model} onChange={(e) => update({ relationship_model: e.target.value as RelationshipModel })} className={inputCls}>
            {RELATIONSHIP_MODELS.map((m) => <option key={m} value={m} className="bg-[#0b0f14]">{RELATIONSHIP_MODEL_LABEL[m]}</option>)}
          </select>
        </Field>
        <Field label="Expires at">
          <input type="datetime-local" value={a.expires_at ? a.expires_at.slice(0, 16) : ""}
            onChange={(e) => update({ expires_at: e.target.value ? new Date(e.target.value).toISOString() : null })} className={inputCls} />
        </Field>
        <Field label="Currency"><input value={a.currency} onChange={(e) => update({ currency: e.target.value.toUpperCase() })} className={inputCls} /></Field>
        <Field label="Summary" full><textarea value={a.summary ?? ""} onChange={(e) => update({ summary: e.target.value })} rows={2} className={inputCls} /></Field>
        <Field label="Body" full><textarea value={a.body ?? ""} onChange={(e) => update({ body: e.target.value })} rows={6} className={inputCls} /></Field>
        <Field label="Internal notes (admin only)" full><textarea value={a.internal_notes ?? ""} onChange={(e) => update({ internal_notes: e.target.value })} rows={2} className={inputCls} /></Field>
        <div className="md:col-span-2 flex items-center justify-between border-t border-white/[0.06] pt-4">
          <div className="text-sm text-silver-dim">Total: <span className="text-silver-bright">{formatMoney(total, a.currency)}</span></div>
          <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] disabled:opacity-60">
            <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </section>

      <section className="rounded-2xl surface-card p-6">
        <h2 className="font-display text-lg text-silver-bright mb-3">Line items</h2>
        <ul className="space-y-2">
          {items.map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
              <div className="min-w-0">
                <div className="text-silver-bright">{i.name}</div>
                {i.description && <div className="text-xs text-silver-dim">{i.description}</div>}
                <div className="mt-0.5 text-xs text-silver-dim">{i.quantity} × {formatMoney(i.unit_amount, a.currency)}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-silver-bright">{formatMoney(i.total_amount, a.currency)}</span>
                <button onClick={() => removeItem(i.id)} className="text-silver-dim hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
          {items.length === 0 && <li className="text-sm text-silver-dim">No line items.</li>}
        </ul>
        <div className="mt-3 grid gap-2 md:grid-cols-5">
          <input value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} placeholder="Item name" className={`${inputCls} md:col-span-2`} />
          <input value={newItem.description} onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} placeholder="Description" className={inputCls} />
          <input type="number" step="0.01" value={newItem.quantity} onChange={(e) => setNewItem({ ...newItem, quantity: Number(e.target.value) })} placeholder="Qty" className={inputCls} />
          <div className="flex gap-2">
            <input type="number" step="0.01" value={newItem.unit_amount} onChange={(e) => setNewItem({ ...newItem, unit_amount: Number(e.target.value) })} placeholder="Unit price" className={inputCls} />
            <button onClick={addItem} className="rounded-full bg-primary px-3 py-2 text-xs font-medium text-[#08111c]"><Plus className="h-3 w-3" /></button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl surface-card p-6">
          <h2 className="font-display text-lg text-silver-bright mb-3">Signatures</h2>
          <ul className="space-y-2">
            {sigs.map((s) => (
              <li key={s.id} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-sm">
                <div className="text-silver-bright">{s.typed_name}</div>
                <div className="text-xs text-silver-dim">{formatDate(s.signed_at)}</div>
              </li>
            ))}
            {sigs.length === 0 && <li className="text-sm text-silver-dim">No signatures yet.</li>}
          </ul>
        </section>
        <section className="rounded-2xl surface-card p-6">
          <h2 className="font-display text-lg text-silver-bright mb-3">Activity</h2>
          <ul className="space-y-2">
            {evs.map((e) => (
              <li key={e.id} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-sm">
                <div className="text-silver-bright">{e.description ?? e.event_type}</div>
                <div className="text-xs text-silver-dim">{formatDate(e.created_at)}</div>
              </li>
            ))}
            {evs.length === 0 && <li className="text-sm text-silver-dim">No events yet.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}

const inputCls = "w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50";
function Field({ label, full, children }: { label: string; full?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block ${full ? "md:col-span-2" : ""}`}>
      <span className="mb-1 block text-xs uppercase tracking-wider text-silver-dim">{label}</span>
      {children}
    </label>
  );
}
