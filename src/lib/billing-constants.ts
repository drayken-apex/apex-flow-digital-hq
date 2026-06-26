import type { Database } from "@/integrations/supabase/types";

export type AgreementType = Database["public"]["Enums"]["agreement_type"];
export type AgreementStatus = Database["public"]["Enums"]["agreement_status"];
export type RelationshipModel = Database["public"]["Enums"]["relationship_model"];
export type InvoiceStatus = Database["public"]["Enums"]["invoice_status"];
export type PaymentStatus = Database["public"]["Enums"]["payment_status"];
export type SubscriptionStatus = Database["public"]["Enums"]["subscription_status"];
export type BillingProvider = Database["public"]["Enums"]["billing_provider"];

export const AGREEMENT_TYPES: AgreementType[] = ["discovery_agreement","build_transfer","build_relationship","maintenance","custom","other"];
export const AGREEMENT_TYPE_LABEL: Record<AgreementType, string> = {
  discovery_agreement: "Discovery Agreement",
  build_transfer: "Build & Transfer",
  build_relationship: "Build & Relationship",
  maintenance: "Maintenance",
  custom: "Custom",
  other: "Other",
};
export const AGREEMENT_STATUSES: AgreementStatus[] = ["draft","sent","viewed","accepted","declined","expired","cancelled"];
export const AGREEMENT_STATUS_LABEL: Record<AgreementStatus, string> = {
  draft: "Draft", sent: "Sent", viewed: "Viewed", accepted: "Accepted",
  declined: "Declined", expired: "Expired", cancelled: "Cancelled",
};
export const AGREEMENT_STATUS_TONE: Record<AgreementStatus, string> = {
  draft: "bg-white/10 text-silver-bright",
  sent: "bg-blue-500/15 text-blue-300",
  viewed: "bg-indigo-500/15 text-indigo-300",
  accepted: "bg-emerald-500/15 text-emerald-300",
  declined: "bg-rose-500/15 text-rose-300",
  expired: "bg-amber-500/15 text-amber-300",
  cancelled: "bg-zinc-500/15 text-zinc-300",
};

export const RELATIONSHIP_MODELS: RelationshipModel[] = ["build_transfer","build_relationship","not_applicable"];
export const RELATIONSHIP_MODEL_LABEL: Record<RelationshipModel, string> = {
  build_transfer: "Build & Transfer",
  build_relationship: "Build & Relationship",
  not_applicable: "Not applicable",
};

export const INVOICE_STATUSES: InvoiceStatus[] = ["draft","sent","paid","partially_paid","overdue","cancelled","refunded"];
export const INVOICE_STATUS_LABEL: Record<InvoiceStatus, string> = {
  draft: "Draft", sent: "Sent", paid: "Paid", partially_paid: "Partially Paid",
  overdue: "Overdue", cancelled: "Cancelled", refunded: "Refunded",
};
export const INVOICE_STATUS_TONE: Record<InvoiceStatus, string> = {
  draft: "bg-white/10 text-silver-bright",
  sent: "bg-blue-500/15 text-blue-300",
  paid: "bg-emerald-500/15 text-emerald-300",
  partially_paid: "bg-teal-500/15 text-teal-300",
  overdue: "bg-rose-500/15 text-rose-300",
  cancelled: "bg-zinc-500/15 text-zinc-300",
  refunded: "bg-amber-500/15 text-amber-300",
};

export const PAYMENT_STATUSES: PaymentStatus[] = ["pending","paid","failed","refunded","cancelled"];
export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: "Pending", paid: "Paid", failed: "Failed", refunded: "Refunded", cancelled: "Cancelled",
};

export function formatMoney(amount: number | string | null | undefined, currency = "USD") {
  if (amount === null || amount === undefined || amount === "") return "—";
  const n = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(n)) return "—";
  try { return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(n); }
  catch { return `${currency} ${n.toFixed(2)}`; }
}

export function formatDate(s: string | null | undefined) {
  if (!s) return "—";
  return new Date(s).toLocaleDateString(undefined, { dateStyle: "medium" });
}
