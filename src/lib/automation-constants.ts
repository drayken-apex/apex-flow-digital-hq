import type { Database } from "@/integrations/supabase/types";

export type AutomationTrigger = Database["public"]["Enums"]["automation_trigger_type"];
export type AutomationAction = Database["public"]["Enums"]["automation_action_type"];
export type AutomationConditionOp = Database["public"]["Enums"]["automation_condition_op"];
export type AutomationRunStatus = Database["public"]["Enums"]["automation_run_status"];
export type AutomationStepStatus = Database["public"]["Enums"]["automation_step_status"];

export const AUTOMATION_TRIGGERS: AutomationTrigger[] = [
  "lead_created","lead_status_changed",
  "organization_created","relationship_status_changed","flow_pillar_changed",
  "discovery_scheduled","discovery_completed",
  "roadmap_created","recommendation_approved",
  "pricing_request_created","pricing_request_approved",
  "project_created","project_status_changed","milestone_completed","document_uploaded",
  "agreement_sent","agreement_accepted",
  "invoice_sent","invoice_paid",
  "message_created","integration_event",
];

export const AUTOMATION_ACTIONS: AutomationAction[] = [
  "create_notification","create_timeline_event","create_conversation","send_internal_message",
  "assign_employee","update_lead_status","update_organization_status","update_project_status",
  "create_task_placeholder","send_email_placeholder","webhook_placeholder",
];

export const AUTOMATION_CONDITION_OPS: AutomationConditionOp[] = [
  "equals","not_equals","contains","greater_than","less_than","is_empty","is_not_empty",
];

export const AUTOMATION_RUN_STATUSES: AutomationRunStatus[] = [
  "pending","running","success","failed","partial","skipped",
];

export const TRIGGER_LABEL: Record<AutomationTrigger, string> = {
  lead_created: "Lead created",
  lead_status_changed: "Lead status changed",
  organization_created: "Organization created",
  relationship_status_changed: "Relationship status changed",
  flow_pillar_changed: "Flow pillar changed",
  discovery_scheduled: "Discovery scheduled",
  discovery_completed: "Discovery completed",
  roadmap_created: "Roadmap created",
  recommendation_approved: "Recommendation approved",
  pricing_request_created: "Pricing request created",
  pricing_request_approved: "Pricing request approved",
  project_created: "Project created",
  project_status_changed: "Project status changed",
  milestone_completed: "Milestone completed",
  document_uploaded: "Document uploaded",
  integration_event: "Integration event",
  agreement_sent: "Agreement sent",
  agreement_accepted: "Agreement accepted",
  invoice_sent: "Invoice sent",
  invoice_paid: "Invoice paid",
  message_created: "Message created",
};

export const ACTION_LABEL: Record<AutomationAction, string> = {
  create_notification: "Create notification",
  create_timeline_event: "Create timeline event",
  create_conversation: "Create conversation",
  send_internal_message: "Send internal message",
  assign_employee: "Assign employee",
  update_lead_status: "Update lead status",
  update_organization_status: "Update organization status",
  update_project_status: "Update project status",
  create_task_placeholder: "Create task (placeholder)",
  send_email_placeholder: "Send email (placeholder)",
  webhook_placeholder: "Webhook (placeholder)",
};

export const OP_LABEL: Record<AutomationConditionOp, string> = {
  equals: "equals",
  not_equals: "does not equal",
  contains: "contains",
  greater_than: "greater than",
  less_than: "less than",
  is_empty: "is empty",
  is_not_empty: "is not empty",
};

export const RUN_STATUS_TONE: Record<AutomationRunStatus, string> = {
  pending: "bg-white/10 text-silver-bright",
  running: "bg-blue-500/15 text-blue-300",
  success: "bg-emerald-500/15 text-emerald-300",
  failed: "bg-rose-500/15 text-rose-300",
  partial: "bg-amber-500/15 text-amber-300",
  skipped: "bg-zinc-500/15 text-zinc-300",
};

export const STEP_STATUS_TONE: Record<AutomationStepStatus, string> = {
  pending: "bg-white/10 text-silver-bright",
  success: "bg-emerald-500/15 text-emerald-300",
  failed: "bg-rose-500/15 text-rose-300",
  skipped: "bg-zinc-500/15 text-zinc-300",
};

export function formatWhen(s: string | null) {
  if (!s) return "—";
  return new Date(s).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
