import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Receipt } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { PageHero, Section } from "@/components/site/Section";
import {
  INVOICE_STATUS_LABEL, INVOICE_STATUS_TONE, formatMoney, formatDate,
} from "@/lib/billing-constants";

export const Route = createFileRoute("/_authenticated/portal/billing")({
  component: PortalBilling,
});

type Invoice = Database["public"]["Tables"]["invoices"]["Row"];
type Item = Database["public"]["Tables"]["invoice_items"]["Row"];
type Payment = Database["public"]["Tables"]["payments"]["Row"];

function PortalBilling() {
  const [invs, setInvs] = useState<Invoice[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [pays, setPays] = useState<Payment[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("invoices")
        .select("id, invoice_number, status, currency, subtotal, tax, total, amount_paid, due_date, issued_at, paid_at, notes, payment_link_url, created_at")
        .order("created_at", { ascending: false });
      setInvs((data ?? []) as Invoice[]);
    })();
  }, []);

  const open = async (id: string) => {
    setOpenId(id);
    const { data: its } = await supabase.from("invoice_items").select("*").eq("invoice_id", id).order("position");
    setItems((its ?? []) as Item[]);
    const { data: ps } = await supabase.from("payments").select("*").eq("invoice_id", id).order("received_at", { ascending: false });
    setPays((ps ?? []) as Payment[]);
  };

  const active = invs.find((i) => i.id === openId) ?? null;

  return (
    <>
      <PageHero eyebrow="Portal" title="Billing" description="Invoices and payment history." />
      <Section>
        {!active ? (
          <ul className="grid gap-3">
            {invs.map((r) => (
              <li key={r.id}>
                <button onClick={() => open(r.id)} className="w-full text-left rounded-2xl surface-card p-5 hover:bg-white/[0.04] transition-colors">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Receipt className="h-5 w-5 text-primary" />
                      <div className="min-w-0">
                        <div className="font-display text-base text-silver-bright truncate">Invoice #{r.invoice_number ?? r.id.slice(0,8)}</div>
                        <div className="text-xs text-silver-dim">Due {formatDate(r.due_date)} · issued {formatDate(r.issued_at)}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm text-silver-bright">{formatMoney(r.total, r.currency)}</span>
                      <span className={`rounded-full px-2.5 py-1 text-xs ${INVOICE_STATUS_TONE[r.status]}`}>{INVOICE_STATUS_LABEL[r.status]}</span>
                    </div>
                  </div>
                </button>
              </li>
            ))}
            {invs.length === 0 && <li className="text-sm text-silver-dim">No invoices yet. Any invoices Apex issues will appear here for review and download.</li>}
          </ul>
        ) : (
          <div className="space-y-4">
            <button onClick={() => setOpenId(null)} className="text-xs text-silver-dim hover:text-silver-bright">← Back to billing</button>
            <div className="rounded-2xl surface-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">Invoice</div>
                  <h2 className="mt-1 font-display text-xl text-silver-bright">#{active.invoice_number ?? active.id.slice(0,8)}</h2>
                  <div className="mt-0.5 text-xs text-silver-dim">Due {formatDate(active.due_date)}</div>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs ${INVOICE_STATUS_TONE[active.status]}`}>{INVOICE_STATUS_LABEL[active.status]}</span>
              </div>

              <ul className="mt-5 divide-y divide-white/[0.06]">
                {items.map((i) => (
                  <li key={i.id} className="flex items-center justify-between py-2 text-sm">
                    <div>
                      <div className="text-silver-bright">{i.name}</div>
                      {i.description && <div className="text-xs text-silver-dim">{i.description}</div>}
                      <div className="text-xs text-silver-dim">{i.quantity} × {formatMoney(i.unit_amount, active.currency)}</div>
                    </div>
                    <div className="text-silver-bright">{formatMoney(i.total_amount, active.currency)}</div>
                  </li>
                ))}
              </ul>

              <div className="mt-4 space-y-1 text-sm border-t border-white/[0.06] pt-4">
                <Row label="Subtotal" value={formatMoney(active.subtotal, active.currency)} />
                <Row label="Tax" value={formatMoney(active.tax, active.currency)} />
                <Row label="Total" value={formatMoney(active.total, active.currency)} bold />
                <Row label="Paid" value={formatMoney(active.amount_paid, active.currency)} />
              </div>

              {active.payment_link_url && Number(active.total ?? 0) - Number(active.amount_paid ?? 0) > 0 && (
                <a
                  href={active.payment_link_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c]"
                >
                  Pay this invoice
                </a>
              )}

              {active.notes && (
                <div className="mt-4 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-sm text-silver-dim">{active.notes}</div>
              )}

              <div className="mt-5">
                <h3 className="text-xs uppercase tracking-[0.14em] text-silver-dim">Payments</h3>
                <ul className="mt-2 space-y-1">
                  {pays.map((p) => (
                    <li key={p.id} className="flex items-center justify-between text-sm">
                      <span className="text-silver-bright">{formatMoney(p.amount, p.currency)} · {p.method ?? "—"}</span>
                      <span className="text-xs text-silver-dim">{formatDate(p.received_at)}</span>
                    </li>
                  ))}
                  {pays.length === 0 && <li className="text-sm text-silver-dim">No payments recorded.</li>}
                </ul>
              </div>

              <button onClick={() => window.print()} className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-silver-bright hover:bg-white/[0.04]">
                Download / print
              </button>
            </div>
          </div>
        )}
      </Section>
    </>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-silver-dim">{label}</span>
      <span className={bold ? "font-display text-lg text-silver-bright" : "text-silver-bright"}>{value}</span>
    </div>
  );
}
