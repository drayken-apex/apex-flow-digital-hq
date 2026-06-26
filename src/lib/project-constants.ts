import type { Database } from "@/integrations/supabase/types";

export type ProjectStatus = Database["public"]["Enums"]["project_status"];
export type ProjectPriority = Database["public"]["Enums"]["project_priority"];
export type ProjectType = Database["public"]["Enums"]["project_type"];

export const PROJECT_STATUSES: ProjectStatus[] = [
  "planned",
  "discovery",
  "in_progress",
  "waiting_on_organization",
  "review",
  "completed",
  "on_hold",
  "cancelled",
];

export const PROJECT_PRIORITIES: ProjectPriority[] = ["low", "medium", "high", "critical"];

export const PROJECT_TYPES: ProjectType[] = [
  "website",
  "ai_receptionist",
  "communications",
  "automation",
  "crm",
  "strategy",
  "analytics",
  "seo",
  "custom_development",
  "other",
];

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  planned: "Planned",
  discovery: "Discovery",
  in_progress: "In Progress",
  waiting_on_organization: "Waiting on Organization",
  review: "Review",
  completed: "Completed",
  on_hold: "On Hold",
  cancelled: "Cancelled",
};

export const PROJECT_PRIORITY_LABEL: Record<ProjectPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const PROJECT_TYPE_LABEL: Record<ProjectType, string> = {
  website: "Website",
  ai_receptionist: "AI Receptionist",
  communications: "Communications",
  automation: "Automation",
  crm: "CRM",
  strategy: "Strategy",
  analytics: "Analytics",
  seo: "SEO",
  custom_development: "Custom Development",
  other: "Other",
};

export const PROJECT_STATUS_TONE: Record<ProjectStatus, string> = {
  planned: "bg-white/10 text-silver-bright",
  discovery: "bg-blue-500/15 text-blue-300",
  in_progress: "bg-emerald-500/15 text-emerald-300",
  waiting_on_organization: "bg-amber-500/15 text-amber-300",
  review: "bg-indigo-500/15 text-indigo-300",
  completed: "bg-teal-500/15 text-teal-300",
  on_hold: "bg-zinc-500/15 text-zinc-300",
  cancelled: "bg-rose-500/15 text-rose-300",
};

export const PRIORITY_TONE: Record<ProjectPriority, string> = {
  low: "bg-white/5 text-silver-dim",
  medium: "bg-blue-500/10 text-blue-300",
  high: "bg-amber-500/15 text-amber-300",
  critical: "bg-rose-500/20 text-rose-300",
};

export function formatDate(s: string | null) {
  if (!s) return "—";
  return new Date(s).toLocaleDateString(undefined, { dateStyle: "medium" });
}

export function formatDateTime(s: string | null) {
  if (!s) return "—";
  return new Date(s).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
