import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Receipt } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  BulkActionBar,
  SelectCheckbox,
  useBulkSelection,
  type BulkAction,
} from "@/components/admin/BulkActions";
import {
  INVOICE_STATUSES, INVOICE_STATUS_LABEL, INVOICE_STATUS_TONE,
  formatMoney, formatDate, type InvoiceStatus,
} from "@/lib/billing-constants";

export const Route = createFileRoute("/_authenticated/admin/billing/")({
  // Filters live in the URL so dashboard tiles can deep-link into a
  // pre-filtered invoice view (e.g. /admin/billing?status=overdue).
  validateSearch: (s: Record<string, unknown>) => ({
    status: typeof s.status === "string" ? s.status : "all",
    q: typeof s.q === "string" ? s.q : "",
  }),
  component: BillingList,
});

type Row = Database["public"]["Tables"]["invoices"]["Row"] & { organization?: { name: string } | null };
type Org = { id: string; name: string };
type SearchState = { status: string; q: string };

const OUTSTANDING: InvoiceStatus[] = ["sent", "overdue", "partially_paid"];

function BillingList() {
  const navigate = useNavigate();
  const { status, q } = Route.useSearch();
  const [rows, setRows] = useState<Row[]>([]);
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ organization_id: "", invoice_number: "" });

  const setFilter = (patch: Partial<SearchState>) => {
    navigate({
      to: "/admin/billing",
      search: (prev: SearchState) => ({ ...prev, ...patch }),
      replace: true,
    });
  };

  const load = async () => {
    const { data } = await supabase.from("invoices").select("*, organization:organizations(name)")
      .order("created_at", { ascending: false }).limit(200);
    setRows((data ?? []) as Row[]);
    const { data: o } = await supabase.from("organizations").select("id, name").order("name");
    setOrgs((o ?? []) as Org[]);
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => rows.filter((r) => {
    if (status === "outstanding" ? !OUTSTANDING.includes(r.status) : status !== "all" && r.status !== status) return false;
    const ql = q.toLowerCase();
    if (ql && !((r.invoice_number ?? "").toLowerCase().includes(ql) || (r.organization?.name ?? "").toLowerCase().includes(ql))) return false;
    return true;
  }), [rows, q, status]);

  const selection = useBulkSelection(filtered.map((r) => r.id));

  const setStatusFor = async (ids: string[], next: InvoiceStatus) => {
    const patch: Database["public"]["Tables"]["invoices"]["Update"] = { status: next };
    if (next === "sent") patch.issued_at = new Date().toISOString();
    if (next === "paid") patch.paid_at = new Date().toISOString();
    const { error } = await supabase.from("invoices").update(patch).in("id", ids);
    if (error) throw new Error(error.message);
  };


  const bulkActions: BulkAction[] = [
    { key: "sent", label: "Mark sent", tone: "primary", run: (ids) => setStatusFor(ids, "sent") },
    { key: "paid", label: "Mark paid", tone: "primary", run: (ids) => setStatusFor(ids, "paid") },
    { key: "overdue", label: "Mark overdue", run: (ids) => setStatusFor(ids, "overdue") },
    {
      key: "cancel", label: "Cancel", tone: "danger",
      confirm: "Cancel {n} invoice(s)? Clients will see them as cancelled.",
      run: (ids) => setStatusFor(ids, "cancelled"),
    },
    {
      key: "delete", label: "Delete", tone: "danger",
      confirm: "Permanently delete {n} invoice(s), including line items and payments? This cannot be undone.",
      run: async (ids) => {
        await supabase.from("invoice_items").delete().in("invoice_id", ids);
        await supabase.from("payments").delete().in("invoice_id", ids);
        const { error } = await supabase.from("invoices").delete().in("id", ids);
        if (error) throw new Error(error.message);
      },
    },
  ];

  const create = async () => {
    if (!form.organization_id) return;
    const { data: u } = await supabase.auth.getUser();
    const { data, error } = await supabase.from("invoices").insert({
      organization_id: form.organization_id, invoice_number: form.invoice_number || null,
      created_by: u.user?.id,
    }).select("id").single();
    if (error) { alert(error.message); return; }
    setCreating(false); setForm({ organization_id: "", invoice_number: "" });
    navigate({ to: "/admin/billing/$id", params: { id: data.id } });
  };

  const totals = useMemo(() => {
    const paid = rows.filter((r) => r.status === "paid").reduce((s, r) => s + Number(r.total ?? 0), 0);
    const outstandingRows = rows.filter((r) => OUTSTANDING.includes(r.status));
    const outstanding = outstandingRows.reduce((s, r) => s + (Number(r.total ?? 0) - Number(r.amount_paid ?? 0)), 0);
    const overdue = rows.filter((r) => r.status === "overdue").reduce((s, r) => s + (Number(r.total ?? 0) - Number(r.amount_paid ?? 0)), 0);
    const drafts = rows.filter((r) => r.status === "draft").length;
    return { paid, outstanding, overdue, drafts, outstandingCount: outstandingRows.length };
  }, [rows]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-silver-bright">Billing</h1>
          <p className="text-sm text-silver-dim">Create, send, collect and reconcile invoices across every organization.</p>
        </div>
        <button onClick={() => setCreating((v) => !v)} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c]">
          <Plus className="h-4 w-4" /> New invoice
        </button>
      </div>

      {/* Each tile filters the list below so a number always leads to the rows behind it. */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total paid" value={formatMoney(totals.paid)} active={status === "paid"} onClick={() => setFilter({ status: "paid" })} />
        <Stat label={`Outstanding (${totals.outstandingCount})`} value={formatMoney(totals.outstanding)} active={status === "outstanding"} onClick={() => setFilter({ status: "outstanding" })} />
        <Stat label="Overdue" value={formatMoney(totals.overdue)} active={status === "overdue"} onClick={() => setFilter({ status: "overdue" })} />
        <Stat label="Drafts" value={String(totals.drafts)} active={status === "draft"} onClick={() => setFilter({ status: "draft" })} />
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
            <input value={q} onChange={(e) => setFilter({ q: e.target.value })} placeholder="Search number or organization"
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] pl-8 pr-3 py-2 text-sm text-silver-bright" />
          </div>
          <select value={status} onChange={(e) => setFilter({ status: e.target.value })} className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright">
            <option value="all" className="bg-[#0b0f14]">All statuses</option>
            <option value="outstanding" className="bg-[#0b0f14]">Outstanding</option>
            {INVOICE_STATUSES.map((s) => <option key={s} value={s} className="bg-[#0b0f14]">{INVOICE_STATUS_LABEL[s]}</option>)}
          </select>
        </div>

        {filtered.length > 0 && (
          <label className="mt-4 flex items-center gap-2 text-xs text-silver-dim">
            <SelectCheckbox
              checked={selection.allSelected}
              indeterminate={selection.someSelected}
              onChange={selection.toggleAll}
              label="Select all invoices in view"
            />
            Select all {filtered.length} in view
          </label>
        )}

        <ul className="mt-2 divide-y divide-white/[0.06]">
          {filtered.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-1">
              <SelectCheckbox
                checked={selection.isSelected(r.id)}
                onChange={() => selection.toggle(r.id)}
                label={`Select invoice ${r.invoice_number ?? r.id.slice(0, 8)}`}
              />
              <Link to="/admin/billing/$id" params={{ id: r.id }} className="flex flex-1 items-center justify-between gap-3 py-2 rounded-lg px-2 hover:bg-white/[0.02] transition-colors">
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
          {filtered.length === 0 && (
            <li className="py-8 text-center text-sm text-silver-dim">
              No invoices match this view. {status !== "all" && (
                <button onClick={() => setFilter({ status: "all" })} className="text-primary underline">Show all invoices</button>
              )}
            </li>
          )}
        </ul>
      </div>

      <BulkActionBar
        count={selection.count}
        ids={selection.ids}
        actions={bulkActions}
        onClear={selection.clear}
        onDone={load}
        noun="invoice"
      />
    </div>
  );
}

function Stat({ label, value, active, onClick }: { label: string; value: string; active?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl surface-card p-5 text-left transition-colors hover:bg-white/[0.03] ${active ? "ring-1 ring-primary/40" : ""}`}
    >
      <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">{label}</div>
      <div className="mt-1 font-display text-2xl text-silver-bright">{value}</div>
    </button>
  );
}
const inputCls = "w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50";
