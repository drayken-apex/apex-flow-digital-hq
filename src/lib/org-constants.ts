import type { Database } from "@/integrations/supabase/types";

export type FlowPillar = Database["public"]["Enums"]["flow_pillar"];
export type RelationshipStatus = Database["public"]["Enums"]["relationship_status"];
export type OrganizationType = Database["public"]["Enums"]["organization_type"];

export const FLOW_PILLARS: FlowPillar[] = [
  "flow_foundation",
  "flow_growth",
  "flow_domination",
  "flow_infinity",
  "flow_international",
];

export const RELATIONSHIP_STATUSES: RelationshipStatus[] = [
  "lead",
  "discovery",
  "planning",
  "active",
  "growing",
  "optimizing",
  "inactive",
  "former",
];

export const ORGANIZATION_TYPES: OrganizationType[] = [
  "home_services",
  "professional_services",
  "retail",
  "healthcare",
  "hospitality",
  "real_estate",
  "trades",
  "other",
];

export const PILLAR_LABEL: Record<FlowPillar, string> = {
  flow_foundation: "Flow Foundation",
  flow_growth: "Flow Growth",
  flow_domination: "Flow Domination",
  flow_infinity: "Flow Infinity",
  flow_international: "Flow International",
};

export const STATUS_LABEL: Record<RelationshipStatus, string> = {
  lead: "Lead",
  discovery: "Discovery",
  planning: "Planning",
  active: "Active",
  growing: "Growing",
  optimizing: "Optimizing",
  inactive: "Inactive",
  former: "Former",
};

export const TYPE_LABEL: Record<OrganizationType, string> = {
  home_services: "Home Services",
  professional_services: "Professional Services",
  retail: "Retail",
  healthcare: "Healthcare",
  hospitality: "Hospitality",
  real_estate: "Real Estate",
  trades: "Trades",
  other: "Other",
};

export const STATUS_TONE: Record<RelationshipStatus, string> = {
  lead: "bg-white/10 text-silver-bright",
  discovery: "bg-blue-500/15 text-blue-300",
  planning: "bg-indigo-500/15 text-indigo-300",
  active: "bg-emerald-500/15 text-emerald-300",
  growing: "bg-teal-500/15 text-teal-300",
  optimizing: "bg-cyan-500/15 text-cyan-300",
  inactive: "bg-amber-500/15 text-amber-300",
  former: "bg-rose-500/15 text-rose-300",
};

export function formatDateTime(s: string) {
  const d = new Date(s);
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
