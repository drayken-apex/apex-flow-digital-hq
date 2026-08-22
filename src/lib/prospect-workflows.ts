// Client-safe types and helpers for the demand-signal workflow engine.
// A workflow watches for a request being marked open / pitched / won / lost and
// routes it: moves the company's pipeline stage, opens a scheduling task, and
// queues a follow-up email from the verified sending domain.

export const WORKFLOW_TRIGGERS = [
  { value: "open", label: "Request marked open" },
  { value: "pitched", label: "Request marked pitched" },
  { value: "won", label: "Request marked won" },
  { value: "lost", label: "Request marked lost" },
] as const;

export const WORKFLOW_TRIGGER_LABEL: Record<string, string> = Object.fromEntries(
  WORKFLOW_TRIGGERS.map((t) => [t.value, t.label]),
);

export const TASK_STATUSES = [
  { value: "open", label: "Open" },
  { value: "done", label: "Done" },
  { value: "skipped", label: "Skipped" },
] as const;

export type SignalWorkflow = {
  id: string;
  name: string;
  trigger_status: string;
  service: string | null;
  enabled: boolean;
  pipeline_status: string | null;
  task_title: string | null;
  task_details: string | null;
  task_due_days: number;
  email_enabled: boolean;
  email_subject: string | null;
  email_body: string | null;
  email_delay_hours: number;
  sort_order: number;
  created_at: string;
};

export type SignalTask = {
  id: string;
  prospect_id: string;
  signal_id: string | null;
  workflow_id: string | null;
  trigger_status: string | null;
  title: string;
  details: string | null;
  due_at: string | null;
  status: string;
  completed_at: string | null;
  created_at: string;
};

export type SignalEmail = {
  id: string;
  prospect_id: string;
  signal_id: string | null;
  workflow_id: string | null;
  trigger_status: string | null;
  to_email: string;
  subject: string;
  body: string;
  send_after: string;
  status: string;
  attempts: number;
  error: string | null;
  sent_at: string | null;
  created_at: string;
};

export type WorkflowRun = {
  id: string;
  workflow_id: string | null;
  signal_id: string | null;
  prospect_id: string | null;
  trigger_status: string;
  actions: Array<{ type: string; to?: string; title?: string; subject?: string }>;
  created_at: string;
};

export const TOKENS = ["{{company}}", "{{service}}", "{{contact}}"] as const;

export function emailStateTone(status: string) {
  switch (status) {
    case "sent":
      return "border-emerald-400/40 bg-emerald-400/10 text-emerald-200";
    case "failed":
      return "border-rose-400/40 bg-rose-400/10 text-rose-200";
    case "cancelled":
      return "border-white/10 bg-white/[0.03] text-silver-dim";
    default:
      return "border-amber-400/40 bg-amber-400/10 text-amber-200";
  }
}

export function taskTone(task: { status: string; due_at: string | null }) {
  if (task.status === "done") return "border-emerald-400/40 bg-emerald-400/10 text-emerald-200";
  if (task.status === "skipped") return "border-white/10 bg-white/[0.03] text-silver-dim";
  if (task.due_at && new Date(task.due_at).getTime() < Date.now())
    return "border-rose-400/40 bg-rose-400/10 text-rose-200";
  return "border-primary/40 bg-primary/10 text-primary";
}

export function dueLabel(due: string | null) {
  if (!due) return "No due date";
  const ms = new Date(due).getTime() - Date.now();
  const days = Math.round(ms / 86_400_000);
  if (days === 0) return "Due today";
  if (days > 0) return `Due in ${days} day${days === 1 ? "" : "s"}`;
  return `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} overdue`;
}
