import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Save, Plus, Trash2, Send, CheckCircle2, Ban, Zap, Wand2, FileText, CreditCard, Copy, RefreshCw } from "lucide-react";
import { createInvoicePaymentLink, checkInvoicePayment } from "@/lib/admin-square-checkout.functions";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  INVOICE_STATUSES, INVOICE_STATUS_LABEL, INVOICE_STATUS_TONE,
  formatMoney, formatDate, type InvoiceStatus,
} from "@/lib/billing-constants";

export const Route = createFileRoute("/_authenticated/admin/billing/$id")({
  component: InvoiceDetail,
});

type Invoice = Database["public"]["Tables"]["invoices"]["Row"];
type Item = Database["public"]["Tables"]["invoice_items"]["Row"];
type Payment = Database["public"]["Tables"]["payments"]["Row"];

function InvoiceDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [inv, setInv] = useState<Invoice | null>(null);
  const [orgName, setOrgName] = useState("");
  const [orgId, setOrgId] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [pays, setPays] = useState<Payment[]>([]);
  const [newItem, setNewItem] = useState({ name: "", description: "", quantity: 1, unit_amount: 0 });
  const [newPay, setNewPay] = useState({ amount: 0, method: "", reference: "" });
  const [saving, setSaving] = useState(false);
  const [numberPrefix, setNumberPrefix] = useState("APEX-");
  const [quickAmount, setQuickAmount] = useState("");
  const [quickLabel, setQuickLabel] = useState("");
  const [squareBusy, setSquareBusy] = useState(false);
  const [squareMsg, setSquareMsg] = useState("");
  const [copied, setCopied] = useState(false);


  const load = async () => {
    const { data } = await supabase.from("invoices").select("*, organization:organizations(id,name)").eq("id", id).single();
    if (data) {
      const { organization, ...rest } = data as Invoice & { organization: { id: string; name: string } | null };
      setInv(rest); setOrgName(organization?.name ?? ""); setOrgId(organization?.id ?? "");
    }
    const { data: its } = await supabase.from("invoice_items").select("*").eq("invoice_id", id).order("position");
    setItems((its ?? []) as Item[]);
    const { data: ps } = await supabase.from("payments").select("*").eq("invoice_id", id).order("received_at", { ascending: false });
    setPays((ps ?? []) as Payment[]);
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  if (!inv) return <div className="text-silver-dim">Loading…</div>;
  const update = (patch: Partial<Invoice>) => setInv({ ...inv, ...patch });

  const recompute = () => {
    const subtotal = items.reduce((s, i) => s + Number(i.total_amount ?? 0), 0);
    const tax = Number(inv.tax ?? 0);
    return { subtotal, total: subtotal + tax };
  };

  const save = async () => {
    setSaving(true);
    const { subtotal, total } = recompute();
    const { id: _i, created_at: _c, updated_at: _u, ...payload } = inv;
    void _i; void _c; void _u;
    const { error } = await supabase.from("invoices").update({ ...payload, subtotal, total }).eq("id", id);
    setSaving(false);
    if (!error) load();
  };

  const setStatus = async (status: InvoiceStatus) => {
    const { error } = await supabase.from("invoices").update({ status }).eq("id", id);
    if (error) alert(error.message); else load();
  };

  const addItem = async () => {
    if (!newItem.name.trim()) return;
    await supabase.from("invoice_items").insert({
      invoice_id: id, name: newItem.name, description: newItem.description || null,
      quantity: newItem.quantity, unit_amount: newItem.unit_amount, position: items.length,
    });
    setNewItem({ name: "", description: "", quantity: 1, unit_amount: 0 });
    load();
  };
  const removeItem = async (iid: string) => { await supabase.from("invoice_items").delete().eq("id", iid); load(); };

  const recordPayment = async () => {
    if (!newPay.amount || !orgId) return;
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("payments").insert({
      organization_id: orgId, invoice_id: id, amount: newPay.amount,
      currency: inv.currency, method: newPay.method || null, reference: newPay.reference || null,
      status: "paid", recorded_by: u.user?.id,
    });
    if (error) { alert(error.message); return; }
    setNewPay({ amount: 0, method: "", reference: "" });
    load();
  };

  /**
   * Suggests the next number in your own sequence: keeps whatever prefix you
   * type and bumps the highest trailing number already used.
   */
  const generateNumber = async () => {
    const { data } = await supabase.from("invoices").select("invoice_number").not("invoice_number", "is", null);
    const prefix = numberPrefix.trim();
    let highest = 0;
    for (const row of (data ?? []) as Array<{ invoice_number: string | null }>) {
      const value = row.invoice_number ?? "";
      if (prefix && !value.startsWith(prefix)) continue;
      const match = value.match(/(\d+)\s*$/);
      if (match) highest = Math.max(highest, Number(match[1]));
    }
    update({ invoice_number: `${prefix}${String(highest + 1).padStart(4, "0")}` });
  };

  /**
   * Sets the whole invoice to a single amount you type in: replaces the line
   * items with one entry so the total matches exactly what you entered.
   */
  const setInvoiceAmount = async () => {
    const amount = Number(quickAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      alert("Enter the invoice amount first.");
      return;
    }
    setSaving(true);
    await supabase.from("invoice_items").delete().eq("invoice_id", id);
    await supabase.from("invoice_items").insert({
      invoice_id: id,
      name: quickLabel.trim() || "Services",
      quantity: 1,
      unit_amount: amount,
      position: 0,
    });
    const tax = Number(inv.tax ?? 0);
    await supabase.from("invoices").update({ subtotal: amount, total: amount + tax }).eq("id", id);
    setSaving(false);
    setQuickAmount("");
    await load();
  };

  /**
   * Marks the invoice as a finished bill: stamps the issue date, defaults a
   * due date if none is set, saves everything, then opens the printable bill.
   */
  const billReady = async () => {
    if (items.length === 0) {
      alert("Add at least one line item before the bill goes out.");
      return;
    }
    setSaving(true);
    const { subtotal, total } = recompute();
    const dueDate =
      inv.due_date ?? new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
    const number =
      inv.invoice_number && inv.invoice_number.trim() ? inv.invoice_number.trim() : `${numberPrefix.trim()}${inv.id.slice(0, 4).toUpperCase()}`;
    const { id: _i, created_at: _c, updated_at: _u, ...payload } = inv;
    void _i; void _c; void _u;
    const { error } = await supabase
      .from("invoices")
      .update({
        ...payload,
        invoice_number: number,
        subtotal,
        total,
        due_date: dueDate,
        issued_at: inv.issued_at ?? new Date().toISOString(),
        status: inv.status === "draft" ? "sent" : inv.status,
      })
      .eq("id", id);
    setSaving(false);
    if (error) { alert(error.message); return; }
    await load();
    navigate({ to: "/admin/billing/$id/bill", params: { id } });
  };

  /** Creates a hosted Square checkout page for whatever balance is left. */
  const createLink = async (recreate: boolean) => {
    setSquareBusy(true); setSquareMsg("");
    try {
      const res = await createInvoicePaymentLink({ data: { invoiceId: id, recreate } });
      setSquareMsg(res.reused ? "Existing checkout link reused." : "Checkout link ready — send it to the customer.");
      await load();
    } catch (e) {
      setSquareMsg(e instanceof Error ? e.message : "Could not create the checkout link.");
    } finally { setSquareBusy(false); }
  };

  const copyLink = async () => {
    if (!inv?.payment_link_url) return;
    try { await navigator.clipboard.writeText(inv.payment_link_url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard unavailable */ }
  };

  /** Asks Square whether the checkout was paid and records it on the invoice. */
  const checkPayment = async () => {
    setSquareBusy(true); setSquareMsg("");
    try {
      const res = await checkInvoicePayment({ data: { invoiceId: id } });
      setSquareMsg(res.message);
      await load();
    } catch (e) {
      setSquareMsg(e instanceof Error ? e.message : "Could not check the payment.");
    } finally { setSquareBusy(false); }
  };

  const activateOrg = async () => {

    if (!orgId) return;
    const { error } = await supabase.rpc("activate_organization", { _organization_id: orgId });
    if (error) alert(error.message); else alert("Organization activated.");
  };

  const { subtotal, total } = recompute();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/billing" search={{ status: "all", q: "" }} className="inline-flex items-center gap-2 text-xs text-silver-dim hover:text-silver-bright">
            <ArrowLeft className="h-3 w-3" /> Back to billing
          </Link>
          <h1 className="mt-2 font-display text-2xl font-semibold text-silver-bright">Invoice #{inv.invoice_number ?? inv.id.slice(0,8)}</h1>
          <div className="text-xs text-silver-dim">{orgName} · created {formatDate(inv.created_at)}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs ${INVOICE_STATUS_TONE[inv.status]}`}>{INVOICE_STATUS_LABEL[inv.status]}</span>
          {inv.status === "draft" && <button onClick={() => setStatus("sent")} className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-[#08111c]"><Send className="h-3 w-3" /> Send</button>}
          {inv.status !== "paid" && inv.status !== "cancelled" && <button onClick={() => setStatus("paid")} className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1.5 text-xs text-emerald-300"><CheckCircle2 className="h-3 w-3" /> Mark paid</button>}
          {inv.status !== "cancelled" && <button onClick={() => setStatus("cancelled")} className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-xs text-silver-dim"><Ban className="h-3 w-3" /> Cancel</button>}
          <button onClick={() => void billReady()} className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-[#08111c]"><FileText className="h-3 w-3" /> Bill ready</button>
          <Link to="/admin/billing/$id/bill" params={{ id }} className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-xs text-silver-dim hover:text-silver-bright">View bill</Link>
          <button onClick={activateOrg} className="inline-flex items-center gap-1 rounded-full bg-primary/20 px-3 py-1.5 text-xs text-primary"><Zap className="h-3 w-3" /> Activate org</button>
        </div>
      </div>

      <section className="rounded-2xl surface-card p-6">
        <h2 className="font-display text-lg text-silver-bright">Invoice amount</h2>
        <p className="mt-1 text-xs text-silver-dim">
          Type the amount you want to bill and it becomes the invoice total — no line-item math needed.
        </p>
        <div className="mt-4 grid gap-2 md:grid-cols-3">
          <input
            type="number"
            step="0.01"
            min="0"
            value={quickAmount}
            onChange={(e) => setQuickAmount(e.target.value)}
            placeholder={`Amount in ${inv.currency}`}
            aria-label="Invoice amount"
            className={inputCls}
          />
          <input
            value={quickLabel}
            onChange={(e) => setQuickLabel(e.target.value)}
            placeholder="What it's for (e.g. Website build)"
            aria-label="Invoice description"
            className={inputCls}
          />
          <button
            onClick={() => void setInvoiceAmount()}
            disabled={saving}
            className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] disabled:opacity-60"
          >
            {saving ? "Saving…" : "Set invoice amount"}
          </button>
        </div>
      </section>

      <section className="rounded-2xl surface-card p-6 grid gap-4 md:grid-cols-3">
        <Field label="Invoice number">
          <div className="flex gap-2">
            <input value={inv.invoice_number ?? ""} onChange={(e) => update({ invoice_number: e.target.value })} placeholder="Any format you want" className={inputCls} />
            <button type="button" onClick={() => void generateNumber()} title="Use the next number in this sequence" className="shrink-0 rounded-lg border border-white/10 px-3 text-xs text-silver-dim hover:border-primary/40 hover:text-primary"><Wand2 className="h-3.5 w-3.5" /></button>
          </div>
          <input value={numberPrefix} onChange={(e) => setNumberPrefix(e.target.value)} placeholder="Prefix, e.g. APEX-" className={`${inputCls} mt-2 text-xs`} aria-label="Invoice number prefix" />
        </Field>
        <Field label="Currency"><input value={inv.currency} onChange={(e) => update({ currency: e.target.value.toUpperCase() })} className={inputCls} /></Field>
        <Field label="Due date"><input type="date" value={inv.due_date ?? ""} onChange={(e) => update({ due_date: e.target.value || null })} className={inputCls} /></Field>
        <Field label="Tax"><input type="number" step="0.01" value={Number(inv.tax ?? 0)} onChange={(e) => update({ tax: Number(e.target.value) })} className={inputCls} /></Field>
        <Field label="Notes (client-visible)" full><textarea value={inv.notes ?? ""} onChange={(e) => update({ notes: e.target.value })} rows={2} className={inputCls} /></Field>
        <Field label="Internal notes (admin only)" full><textarea value={inv.internal_notes ?? ""} onChange={(e) => update({ internal_notes: e.target.value })} rows={2} className={inputCls} /></Field>
        <div className="md:col-span-3 flex items-center justify-between border-t border-white/[0.06] pt-4">
          <div className="text-sm text-silver-dim space-y-0.5">
            <div>Subtotal: <span className="text-silver-bright">{formatMoney(subtotal, inv.currency)}</span></div>
            <div>Tax: <span className="text-silver-bright">{formatMoney(inv.tax, inv.currency)}</span></div>
            <div>Total: <span className="text-silver-bright font-display text-lg">{formatMoney(total, inv.currency)}</span></div>
            <div>Paid: <span className="text-emerald-300">{formatMoney(inv.amount_paid, inv.currency)}</span></div>
          </div>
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
                <div className="mt-0.5 text-xs text-silver-dim">{i.quantity} × {formatMoney(i.unit_amount, inv.currency)}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-silver-bright">{formatMoney(i.total_amount, inv.currency)}</span>
                <button onClick={() => removeItem(i.id)} className="text-silver-dim hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
          {items.length === 0 && <li className="text-sm text-silver-dim">No items.</li>}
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

      <section className="rounded-2xl surface-card p-6">
        <h2 className="font-display text-lg text-silver-bright mb-3">Payments</h2>
        <ul className="space-y-2">
          {pays.map((p) => (
            <li key={p.id} className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-sm">
              <div>
                <div className="text-silver-bright">{formatMoney(p.amount, p.currency)} · {p.method ?? "—"}</div>
                <div className="text-xs text-silver-dim">{formatDate(p.received_at)}{p.reference ? ` · ref ${p.reference}` : ""}</div>
              </div>
              <span className="text-xs text-silver-dim">{p.status}</span>
            </li>
          ))}
          {pays.length === 0 && <li className="text-sm text-silver-dim">No payments recorded.</li>}
        </ul>
        <div className="mt-3 grid gap-2 md:grid-cols-4">
          <input type="number" step="0.01" value={newPay.amount} onChange={(e) => setNewPay({ ...newPay, amount: Number(e.target.value) })} placeholder="Amount" className={inputCls} />
          <input value={newPay.method} onChange={(e) => setNewPay({ ...newPay, method: e.target.value })} placeholder="Method (e.g. ACH, card)" className={inputCls} />
          <input value={newPay.reference} onChange={(e) => setNewPay({ ...newPay, reference: e.target.value })} placeholder="Reference" className={inputCls} />
          <button onClick={recordPayment} className="rounded-full bg-primary px-3 py-2 text-sm font-medium text-[#08111c]">Record payment</button>
        </div>
      </section>

      <section className="rounded-2xl surface-card p-6">
        <h2 className="font-display text-lg text-silver-bright">Card payment (Square)</h2>
        <p className="mt-1 text-xs text-silver-dim">
          Create a secure Square checkout page for the balance due, send it to the customer, then confirm the payment here.
        </p>
        {inv.payment_link_url ? (
          <div className="mt-4 space-y-3">
            <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
              <div className="text-xs uppercase tracking-wider text-silver-dim">Checkout link</div>
              <a href={inv.payment_link_url} target="_blank" rel="noreferrer" className="break-all text-sm text-primary hover:underline">
                {inv.payment_link_url}
              </a>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => void copyLink()} className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-xs text-silver-dim hover:text-silver-bright">
                <Copy className="h-3 w-3" /> {copied ? "Copied" : "Copy link"}
              </button>
              <button onClick={() => void checkPayment()} disabled={squareBusy} className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-[#08111c] disabled:opacity-60">
                <RefreshCw className="h-3 w-3" /> Check payment
              </button>
              <button onClick={() => void createLink(true)} disabled={squareBusy} className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-xs text-silver-dim hover:text-silver-bright disabled:opacity-60">
                New link for current balance
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => void createLink(false)} disabled={squareBusy} className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] disabled:opacity-60">
            <CreditCard className="h-4 w-4" /> {squareBusy ? "Creating…" : "Create Square checkout link"}
          </button>
        )}
        {squareMsg && <p className="mt-3 text-xs text-silver-dim">{squareMsg}</p>}
      </section>
    </div>

  );
}

const inputCls = "w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50";
function Field({ label, full, children }: { label: string; full?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block ${full ? "md:col-span-3" : ""}`}>
      <span className="mb-1 block text-xs uppercase tracking-wider text-silver-dim">{label}</span>
      {children}
    </label>
  );
}
