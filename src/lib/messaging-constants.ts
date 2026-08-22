import type { Database } from "@/integrations/supabase/types";

export type ConversationType = Database["public"]["Enums"]["conversation_type"];
export type NotificationType = Database["public"]["Enums"]["notification_type"];
export type ParticipantRole = Database["public"]["Enums"]["participant_role"];

export const CONVERSATION_TYPES: ConversationType[] = [
  "general","lead","organization","discovery","roadmap","project","pricing_request","support","billing",
];

export const CONVERSATION_TYPE_LABEL: Record<ConversationType, string> = {
  general: "General",
  lead: "Lead",
  organization: "Organization",
  discovery: "Discovery",
  roadmap: "Roadmap",
  project: "Project",
  pricing_request: "Pricing Request",
  support: "Support",
  billing: "Billing",
};

export const CONVERSATION_TYPE_TONE: Record<ConversationType, string> = {
  general: "bg-white/10 text-silver-bright",
  lead: "bg-amber-500/15 text-amber-300",
  organization: "bg-blue-500/15 text-blue-300",
  discovery: "bg-indigo-500/15 text-indigo-300",
  roadmap: "bg-violet-500/15 text-violet-300",
  project: "bg-emerald-500/15 text-emerald-300",
  pricing_request: "bg-teal-500/15 text-teal-300",
  support: "bg-rose-500/15 text-rose-300",
  billing: "bg-zinc-500/15 text-zinc-300",
};

export const NOTIFICATION_TYPES: NotificationType[] = [
  "new_lead","lead_converted","discovery_scheduled","discovery_completed",
  "roadmap_created","recommendation_created","pricing_requested","pricing_request_approved",
  "project_created","project_status_changed","milestone_completed","document_uploaded","new_message",
  "agreement_sent","agreement_accepted","agreement_declined",
  "invoice_sent","invoice_paid","invoice_overdue","payment_recorded",
  "demand_signal_priority",
];

export const NOTIFICATION_TYPE_LABEL: Record<NotificationType, string> = {
  new_lead: "New lead",
  lead_converted: "Lead converted",
  discovery_scheduled: "Discovery scheduled",
  discovery_completed: "Discovery completed",
  roadmap_created: "Roadmap created",
  recommendation_created: "Recommendation created",
  pricing_requested: "Pricing requested",
  pricing_request_approved: "Pricing approved",
  project_created: "Project created",
  project_status_changed: "Project status changed",
  milestone_completed: "Milestone completed",
  document_uploaded: "Document uploaded",
  new_message: "New message",
  agreement_sent: "Agreement sent",
  agreement_accepted: "Agreement accepted",
  agreement_declined: "Agreement declined",
  invoice_sent: "Invoice sent",
  invoice_paid: "Invoice paid",
  invoice_overdue: "Invoice overdue",
  payment_recorded: "Payment recorded",
  demand_signal_priority: "Priority demand request",
};

export function formatWhen(s: string | null) {
  if (!s) return "—";
  return new Date(s).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
