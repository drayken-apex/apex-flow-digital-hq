import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Printer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { formatMoney, formatDate, INVOICE_STATUS_LABEL } from "@/lib/billing-constants";

export const Route = createFileRoute("/_authenticated/admin/billing/$id/bill")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Bill — Apex Owner Console" },
      { name: "description", content: "Print-ready bill for this invoice." },
      { property: "og:title", content: "Bill — Apex Owner Console" },
      { property: "og:description", content: "Print-ready bill for this invoice." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: BillView,
});

type Invoice = Database["public"]["Tables"]["invoices"]["Row"];
type Item = Database["public"]["Tables"]["invoice_items"]["Row"];

/** A clean, printable bill the owner can hand or email to a client as-is. */
function BillView() {
  const { id } = Route.useParams();
  const [inv, setInv] = useState<Invoice | null>(null);
  const [org, setOrg] = useState<{ name: string; billing_email?: string | null } | null>(null);
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("invoices")
        .select("*, organization:organizations(name)")
        .eq("id", id)
        .single();
      if (data) {
        const { organization, ...rest } = data as Invoice & { organization: { name: string } | null };
        setInv(rest);
        setOrg(organization);
      }
      const { data: its } = await supabase.from("invoice_items").select("*").eq("invoice_id", id).order("position");
      setItems((its ?? []) as Item[]);
    })();
  }, [id]);

  if (!inv) return <div className="text-silver-dim">Loading bill…</div>;

  const balance = Number(inv.total ?? 0) - Number(inv.amount_paid ?? 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to="/admin/billing/$id" params={{ id }} className="inline-flex items-center gap-2 text-xs text-silver-dim hover:text-silver-bright">
          <ArrowLeft className="h-3 w-3" /> Back to invoice
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c]"
        >
          <Printer className="h-4 w-4" /> Print or save as PDF
        </button>
      </div>

      <div className="mx-auto max-w-3xl rounded-2xl bg-white p-10 text-[#1f2430] shadow-xl print:rounded-none print:shadow-none">
        <div className="flex items-start justify-between gap-6 border-b border-[#e6e8ee] pb-6">
          <div>
            <div className="text-lg font-semibold">Apex Flow Solutions LLC</div>
            <div className="text-sm text-[#6b7280]">apexflowsolutions.org</div>
            <div className="text-sm text-[#6b7280]">billing@apexflowsolutions.org</div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-[0.16em] text-[#6b7280]">Invoice</div>
            <div className="text-2xl font-semibold">#{inv.invoice_number ?? inv.id.slice(0, 8)}</div>
            <div className="text-sm text-[#6b7280]">{INVOICE_STATUS_LABEL[inv.status]}</div>
          </div>
        </div>

        <div className="grid gap-6 py-6 sm:grid-cols-2">
          <div>
            <div className="text-xs uppercase tracking-[0.16em] text-[#6b7280]">Billed to</div>
            <div className="mt-1 font-medium">{org?.name ?? "—"}</div>
          </div>
          <div className="sm:text-right">
            <div className="text-xs uppercase tracking-[0.16em] text-[#6b7280]">Dates</div>
            <div className="mt-1 text-sm">Issued: {inv.issued_at ? formatDate(inv.issued_at) : "Not issued yet"}</div>
            <div className="text-sm">Due: {inv.due_date ? formatDate(inv.due_date) : "On receipt"}</div>
          </div>
        </div>

        <table className="w-full text-left text-sm">
          <thead className="border-y border-[#e6e8ee] text-xs uppercase tracking-wide text-[#6b7280]">
            <tr>
              <th className="py-2">Item</th>
              <th className="py-2 text-right">Qty</th>
              <th className="py-2 text-right">Unit</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} className="border-b border-[#f0f1f5]">
                <td className="py-3">
                  <div className="font-medium">{i.name}</div>
                  {i.description && <div className="text-xs text-[#6b7280]">{i.description}</div>}
                </td>
                <td className="py-3 text-right">{i.quantity}</td>
                <td className="py-3 text-right">{formatMoney(i.unit_amount, inv.currency)}</td>
                <td className="py-3 text-right">{formatMoney(i.total_amount, inv.currency)}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={4} className="py-6 text-center text-[#6b7280]">
                  No line items yet — add them on the invoice before sending this bill.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="mt-6 flex justify-end">
          <div className="w-full max-w-xs space-y-1 text-sm">
            <Row label="Subtotal" value={formatMoney(inv.subtotal, inv.currency)} />
            <Row label="Tax" value={formatMoney(inv.tax, inv.currency)} />
            <Row label="Total" value={formatMoney(inv.total, inv.currency)} strong />
            <Row label="Paid" value={formatMoney(inv.amount_paid, inv.currency)} />
            <Row label="Balance due" value={formatMoney(balance, inv.currency)} strong />
          </div>
        </div>

        {inv.payment_link_url && balance > 0 && (
          <div className="mt-6 rounded-lg border border-[#e6e8ee] bg-[#f8fafc] p-4 text-sm">
            <div className="text-xs uppercase tracking-[0.16em] text-[#6b7280]">Pay online</div>
            <a href={inv.payment_link_url} className="break-all text-[#0f4c81] underline">{inv.payment_link_url}</a>
            <p className="mt-1 text-xs text-[#6b7280]">Secure card checkout hosted by Square.</p>
          </div>
        )}

        {inv.notes && (
          <div className="mt-8 border-t border-[#e6e8ee] pt-4 text-sm text-[#4b5563]">
            <div className="text-xs uppercase tracking-[0.16em] text-[#6b7280]">Notes</div>
            <p className="mt-1 whitespace-pre-line">{inv.notes}</p>
          </div>
        )}

        <p className="mt-8 text-xs text-[#6b7280]">
          Thank you for working with Apex Flow Solutions. Questions about this bill? Reply to the email it came from
          and it goes straight to Drayken.
        </p>
      </div>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[#6b7280]">{label}</span>
      <span className={strong ? "font-semibold" : ""}>{value}</span>
    </div>
  );
}
