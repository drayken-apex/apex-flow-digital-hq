import type { Database } from "@/integrations/supabase/types";

export type CapabilityCategory = Database["public"]["Enums"]["capability_category"];
export type PricingType = Database["public"]["Enums"]["pricing_type"];
export type PricingRequestStatus = Database["public"]["Enums"]["pricing_request_status"];

export const CAPABILITY_CATEGORIES: CapabilityCategory[] = [
  "business_presence",
  "business_communications",
  "business_operations",
  "business_strategy",
  "business_intelligence",
  "custom_development",
  "apex_core",
  "other",
];

export const CATEGORY_LABEL: Record<CapabilityCategory, string> = {
  business_presence: "Business Presence",
  business_communications: "Business Communications",
  business_operations: "Business Operations",
  business_strategy: "Business Strategy",
  business_intelligence: "Business Intelligence",
  custom_development: "Custom Development",
  apex_core: "Apex Core / Platform",
  other: "Other",
};

export const PRICING_TYPES: PricingType[] = [
  "one_time",
  "monthly",
  "setup_plus_monthly",
  "custom",
  "consultation_based",
];

export const PRICING_TYPE_LABEL: Record<PricingType, string> = {
  one_time: "One-Time",
  monthly: "Monthly",
  setup_plus_monthly: "Setup + Monthly",
  custom: "Custom",
  consultation_based: "Consultation-Based",
};

export const PRICING_REQUEST_STATUSES: PricingRequestStatus[] = [
  "requested",
  "reviewing",
  "approved",
  "declined",
  "converted",
];

export const REQUEST_STATUS_LABEL: Record<PricingRequestStatus, string> = {
  requested: "Requested",
  reviewing: "Reviewing",
  approved: "Approved",
  declined: "Declined",
  converted: "Converted to Project",
};

export const REQUEST_STATUS_TONE: Record<PricingRequestStatus, string> = {
  requested: "bg-white/10 text-silver-bright",
  reviewing: "bg-blue-500/15 text-blue-300",
  approved: "bg-emerald-500/15 text-emerald-300",
  declined: "bg-rose-500/15 text-rose-300",
  converted: "bg-teal-500/15 text-teal-300",
};

export function formatMoney(n: number | null | undefined): string {
  if (n == null) return "—";
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(n));
}
