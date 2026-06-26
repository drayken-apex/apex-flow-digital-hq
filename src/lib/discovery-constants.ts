import type { Database } from "@/integrations/supabase/types";

export type DiscoveryStatus = Database["public"]["Enums"]["discovery_status"];
export type RoadmapStatus = Database["public"]["Enums"]["roadmap_status"];
export type RoadmapItemStatus = Database["public"]["Enums"]["roadmap_item_status"];
export type RecommendationStatus = Database["public"]["Enums"]["recommendation_status"];
export type BudgetRange = Database["public"]["Enums"]["budget_range"];
export type TimelinePreference = Database["public"]["Enums"]["timeline_preference"];
export type RelationshipPreference = Database["public"]["Enums"]["relationship_preference"];

export const DISCOVERY_STATUSES: DiscoveryStatus[] = [
  "requested", "scheduled", "in_progress", "completed", "cancelled", "follow_up_needed",
];
export const ROADMAP_STATUSES: RoadmapStatus[] = [
  "draft", "presented", "approved", "active", "completed", "archived",
];
export const ROADMAP_ITEM_STATUSES: RoadmapItemStatus[] = [
  "recommended", "approved", "declined", "deferred", "converted",
];
export const RECOMMENDATION_STATUSES: RecommendationStatus[] = [
  "draft", "presented", "approved", "declined", "deferred", "converted",
];
export const BUDGET_RANGES: BudgetRange[] = [
  "under_5k", "5k_15k", "15k_50k", "50k_150k", "150k_plus", "undisclosed",
];
export const TIMELINE_PREFERENCES: TimelinePreference[] = [
  "immediate", "one_to_three_months", "three_to_six_months", "six_to_twelve_months", "exploratory",
];
export const RELATIONSHIP_PREFERENCES: RelationshipPreference[] = [
  "project_based", "ongoing_partnership", "retainer", "undecided",
];

export const DISCOVERY_STATUS_LABEL: Record<DiscoveryStatus, string> = {
  requested: "Requested",
  scheduled: "Scheduled",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
  follow_up_needed: "Follow Up Needed",
};
export const ROADMAP_STATUS_LABEL: Record<RoadmapStatus, string> = {
  draft: "Draft",
  presented: "Presented",
  approved: "Approved",
  active: "Active",
  completed: "Completed",
  archived: "Archived",
};
export const ROADMAP_ITEM_STATUS_LABEL: Record<RoadmapItemStatus, string> = {
  recommended: "Recommended",
  approved: "Approved",
  declined: "Declined",
  deferred: "Deferred",
  converted: "Converted to Project",
};
export const RECOMMENDATION_STATUS_LABEL: Record<RecommendationStatus, string> = {
  draft: "Draft",
  presented: "Presented",
  approved: "Approved",
  declined: "Declined",
  deferred: "Deferred",
  converted: "Converted",
};
export const BUDGET_RANGE_LABEL: Record<BudgetRange, string> = {
  under_5k: "Under $5k",
  "5k_15k": "$5k – $15k",
  "15k_50k": "$15k – $50k",
  "50k_150k": "$50k – $150k",
  "150k_plus": "$150k+",
  undisclosed: "Undisclosed",
};
export const TIMELINE_PREFERENCE_LABEL: Record<TimelinePreference, string> = {
  immediate: "Immediate",
  one_to_three_months: "1–3 months",
  three_to_six_months: "3–6 months",
  six_to_twelve_months: "6–12 months",
  exploratory: "Exploratory",
};
export const RELATIONSHIP_PREFERENCE_LABEL: Record<RelationshipPreference, string> = {
  project_based: "Project-based",
  ongoing_partnership: "Ongoing partnership",
  retainer: "Retainer",
  undecided: "Undecided",
};

export const DISCOVERY_STATUS_TONE: Record<DiscoveryStatus, string> = {
  requested: "bg-white/10 text-silver-bright",
  scheduled: "bg-blue-500/15 text-blue-300",
  in_progress: "bg-emerald-500/15 text-emerald-300",
  completed: "bg-teal-500/15 text-teal-300",
  cancelled: "bg-rose-500/15 text-rose-300",
  follow_up_needed: "bg-amber-500/15 text-amber-300",
};
export const ROADMAP_STATUS_TONE: Record<RoadmapStatus, string> = {
  draft: "bg-white/10 text-silver-bright",
  presented: "bg-blue-500/15 text-blue-300",
  approved: "bg-emerald-500/15 text-emerald-300",
  active: "bg-teal-500/15 text-teal-300",
  completed: "bg-indigo-500/15 text-indigo-300",
  archived: "bg-zinc-500/15 text-zinc-300",
};
export const ROADMAP_ITEM_STATUS_TONE: Record<RoadmapItemStatus, string> = {
  recommended: "bg-white/10 text-silver-bright",
  approved: "bg-emerald-500/15 text-emerald-300",
  declined: "bg-rose-500/15 text-rose-300",
  deferred: "bg-amber-500/15 text-amber-300",
  converted: "bg-teal-500/15 text-teal-300",
};
export const RECOMMENDATION_STATUS_TONE: Record<RecommendationStatus, string> = {
  draft: "bg-white/10 text-silver-bright",
  presented: "bg-blue-500/15 text-blue-300",
  approved: "bg-emerald-500/15 text-emerald-300",
  declined: "bg-rose-500/15 text-rose-300",
  deferred: "bg-amber-500/15 text-amber-300",
  converted: "bg-teal-500/15 text-teal-300",
};
