import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Receipt } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  INVOICE_STATUSES, INVOICE_STATUS_LABEL, INVOICE_STATUS_TONE,
  formatMoney, formatDate, type InvoiceStatus,
} from "@/lib/billing-constants";

export const Route = createFileRoute("/_authenticated/admin/billing/")({
  component: BillingList,
});

type Row = Database["public"]["Tables"]["invoices"]["Row"] & { organization?: { name: string } | null };
type Org = { id: string; name: string };

function BillingList() {
  const [rows, setRows] = useState<Row[]>([]);
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<InvoiceStatus | "all">("all");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ organization_id: "", invoice_number: "" });

  const load = async () => {
    const { data } = await supabase.from("invoices").select("*, organization:organizations(name)")
      .order("created_at", { ascending: false }).limit(200);
    setRows((data ?? []) as Row[]);
    const { data: o } = await supabase.from("organizations").select("id, name").order("name");
    setOrgs((o ?? []) as Org[]);
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => rows.filter((r) => {
    if (status !== "all" && r.status !== status) return false;
    const ql = q.toLowerCase();
    if (ql && !((r.invoice_number ?? "").toLowerCase().includes(ql) || (r.organization?.name ?? "").toLowerCase().includes(ql))) return false;
    return true;
  }), [rows, q, status]);

  const create = async () => {
    if (!form.organization_id) return;
    const { data: u } = await supabase.auth.getUser();
    const { data, error } = await supabase.from("invoices").insert({
      organization_id: form.organization_id, invoice_number: form.invoice_number || null,
      created_by: u.user?.id,
    }).select("id").single();
    if (error) { alert(error.message); return; }
    setCreating(false); setForm({ organization_id: "", invoice_number: "" });
    window.location.assign(`/admin/billing/${data.id}`);
  };

  const totals = useMemo(() => {
    const paid = rows.filter((r) => r.status === "paid").reduce((s, r) => s + Number(r.total ?? 0), 0);
    const outstanding = rows.filter((r) => r.status === "sent" || r.status === "overdue" || r.status === "partially_paid")
      .reduce((s, r) => s + (Number(r.total ?? 0) - Number(r.amount_paid ?? 0)), 0);
    return { paid, outstanding };
  }, [rows]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-silver-bright">Billing</h1>
          <p className="text-sm text-silver-dim">Invoices, payments, and subscription state.</p>
        </div>
        <button onClick={() => setCreating((v) => !v)} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c]">
          <Plus className="h-4 w-4" /> New invoice
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label="Total paid" value={formatMoney(totals.paid)} />
        <Stat label="Outstanding" value={formatMoney(totals.outstanding)} />
      </div>

      {creating && (
        <div className="rounded-2xl surface-card p-5 grid gap-3 md:grid-cols-3">
          <select value={form.organization_id} onChange={(e) => setForm({ ...form, organization_id: e.target.value })} className={inputCls}>
            <option value="" className="bg-[#0b0f14]">— Organization —</option>
            {orgs.map((o) => <option key={o.id} value={o.id} className="bg-[#0b0f14]">{o.name}</option>)}
          </select>
          <input value={form.invoice_number} onChange={(e) => setForm({ ...form, invoice_number: e.target.value })} placeholder="Invoice number (optional)" className={inputCls} />
          <button onClick={create} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c]">Create draft</button>
        </div>
      )}

      <div className="rounded-2xl surface-card p-5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-silver-dim" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search number or organization"
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] pl-8 pr-3 py-2 text-sm text-silver-bright" />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value as InvoiceStatus | "all")} className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright">
            <option value="all" className="bg-[#0b0f14]">All statuses</option>
            {INVOICE_STATUSES.map((s) => <option key={s} value={s} className="bg-[#0b0f14]">{INVOICE_STATUS_LABEL[s]}</option>)}
          </select>
        </div>

        <ul className="mt-4 divide-y divide-white/[0.06]">
          {filtered.map((r) => (
            <li key={r.id}>
              <Link to="/admin/billing/$id" params={{ id: r.id }} className="flex items-center justify-between gap-3 py-3 rounded-lg px-2 -mx-2 hover:bg-white/[0.02] transition-colors">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-silver-dim" />
                    <span className="text-silver-bright">#{r.invoice_number ?? r.id.slice(0,8)}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-silver-dim">{r.organization?.name ?? "—"} · due {formatDate(r.due_date)}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-silver-bright">{formatMoney(r.total, r.currency)}</span>
                  <span className={`rounded-full px-2.5 py-1 text-xs ${INVOICE_STATUS_TONE[r.status]}`}>{INVOICE_STATUS_LABEL[r.status]}</span>
                </div>
              </Link>
            </li>
          ))}
          {filtered.length === 0 && <li className="py-8 text-center text-sm text-silver-dim">No invoices yet.</li>}
        </ul>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl surface-card p-5">
      <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">{label}</div>
      <div className="mt-1 font-display text-2xl text-silver-bright">{value}</div>
    </div>
  );
}
const inputCls = "w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50";
