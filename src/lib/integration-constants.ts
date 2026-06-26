import type { Database } from "@/integrations/supabase/types";

export type IntegrationProvider = Database["public"]["Enums"]["integration_provider"];
export type IntegrationCategory = Database["public"]["Enums"]["integration_category"];
export type IntegrationConnectionStatus = Database["public"]["Enums"]["integration_connection_status"];
export type IntegrationEventType = Database["public"]["Enums"]["integration_event_type"];
export type IntegrationSyncDirection = Database["public"]["Enums"]["integration_sync_direction"];
export type IntegrationSyncStatus = Database["public"]["Enums"]["integration_sync_status"];
export type IntegrationWebhookStatus = Database["public"]["Enums"]["integration_webhook_status"];

export const PROVIDER_LABEL: Record<IntegrationProvider, string> = {
  gohighlevel: "GoHighLevel",
  stripe: "Stripe",
  square: "Square",
  google_calendar: "Google Calendar",
  microsoft_outlook: "Microsoft Outlook",
  google_workspace: "Google Workspace",
  microsoft_365: "Microsoft 365",
  resend: "Resend",
  sendgrid: "SendGrid",
  twilio: "Twilio",
  hubspot: "HubSpot",
  salesforce: "Salesforce",
  quickbooks: "QuickBooks",
  zapier: "Zapier",
  make: "Make",
  custom_webhook: "Custom Webhook",
  other: "Other",
};

export const CATEGORY_LABEL: Record<IntegrationCategory, string> = {
  crm: "CRM",
  payments: "Payments",
  calendar: "Calendar",
  email: "Email",
  sms_voice: "SMS / Voice",
  accounting: "Accounting",
  automation: "Automation",
  storage: "Storage",
  analytics: "Analytics",
  other: "Other",
};

export const CONNECTION_STATUSES: IntegrationConnectionStatus[] = [
  "not_connected","pending","connected","error","disabled","expired",
];

export const STATUS_LABEL: Record<IntegrationConnectionStatus, string> = {
  not_connected: "Not connected",
  pending: "Pending",
  connected: "Connected",
  error: "Error",
  disabled: "Disabled",
  expired: "Expired",
};

export const STATUS_TONE: Record<IntegrationConnectionStatus, string> = {
  not_connected: "bg-white/10 text-silver-bright",
  pending: "bg-amber-500/15 text-amber-300",
  connected: "bg-emerald-500/15 text-emerald-300",
  error: "bg-rose-500/15 text-rose-300",
  disabled: "bg-zinc-500/15 text-zinc-300",
  expired: "bg-orange-500/15 text-orange-300",
};

export const EVENT_LABEL: Record<IntegrationEventType, string> = {
  connection_created: "Connection created",
  connection_connected: "Connection connected",
  connection_error: "Connection error",
  connection_disabled: "Connection disabled",
  sync_started: "Sync started",
  sync_completed: "Sync completed",
  sync_failed: "Sync failed",
  webhook_received: "Webhook received",
  webhook_processed: "Webhook processed",
};

export const SYNC_STATUS_TONE: Record<IntegrationSyncStatus, string> = {
  pending: "bg-white/10 text-silver-bright",
  running: "bg-blue-500/15 text-blue-300",
  success: "bg-emerald-500/15 text-emerald-300",
  failed: "bg-rose-500/15 text-rose-300",
  partial: "bg-amber-500/15 text-amber-300",
};

export function formatWhen(s: string | null) {
  if (!s) return "—";
  return new Date(s).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export const PROVIDERS: IntegrationProvider[] = Object.keys(PROVIDER_LABEL) as IntegrationProvider[];
export const CATEGORIES: IntegrationCategory[] = Object.keys(CATEGORY_LABEL) as IntegrationCategory[];
