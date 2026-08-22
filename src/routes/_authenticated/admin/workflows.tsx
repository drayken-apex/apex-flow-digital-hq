import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Crown,
  Loader2,
  Mail,
  Plus,
  Route as RouteIcon,
  Send,
  Trash2,
  CalendarClock,
  CheckCircle2,
  XCircle,
  Play,
  BellRing,
  Radio,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { PROSPECT_STATUSES, PROSPECT_STATUS_LABEL, shortDate } from "@/lib/owner-console";
import { DEMAND_SERVICES, DEMAND_SERVICE_LABEL } from "@/lib/demand-signals";
import {
  WORKFLOW_TRIGGERS,
  WORKFLOW_TRIGGER_LABEL,
  dueLabel,
  emailStateTone,
  taskTone,
  type SignalEmail,
  type SignalTask,
  type SignalWorkflow,
  type WorkflowRun,
} from "@/lib/prospect-workflows";
import {
  runSignalFollowupsNow,
  resumeSignalFollowups,
  runDemandAlertsNow,
  resumeDemandAlerts,
} from "@/lib/admin-prospect-workflows.functions";

export const Route = createFileRoute("/_authenticated/admin/workflows")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Signal Workflows — Apex Owner Console" },
      {
        name: "description",
        content:
          "Route new prospect demand signals into the right pipeline stage, scheduling tasks and follow-up emails automatically.",
      },
      { property: "og:title", content: "Signal Workflows — Apex Owner Console" },
      {
        property: "og:description",
        content: "Automatic routing for open, pitched, won and lost prospect requests.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: WorkflowsPage,
});

type CompanyLite = { id: string; name: string };

type AlertSettings = {
  in_app_enabled: boolean;
  email_enabled: boolean;
  min_confidence: number;
  priority_services: string[];
  recipients: string[];
  email_subject: string;
};

type DemandAlert = {
  id: string;
  signal_id: string | null;
  prospect_id: string | null;
  company_name: string;
  service: string;
  confidence: number | null;
  reason: string;
  summary: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  in_app_sent: boolean;
  email_status: string;
  error: string | null;
  sent_at: string | null;
  acknowledged_at: string | null;
  attempts?: number;
  created_at: string;
};

const field =
  "w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/40 focus:outline-none";
const chip =
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] uppercase tracking-[0.12em]";
const btn =
  "inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-silver-bright transition hover:border-primary/40 hover:text-primary disabled:opacity-50";

function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<SignalWorkflow[]>([]);
  const [tasks, setTasks] = useState<SignalTask[]>([]);
  const [emails, setEmails] = useState<SignalEmail[]>([]);
  const [runs, setRuns] = useState<WorkflowRun[]>([]);
  const [companies, setCompanies] = useState<Record<string, string>>({});
  const [paused, setPaused] = useState<{ paused: boolean; reason: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [tab, setTab] = useState<"rules" | "alerts" | "tasks" | "emails" | "runs">("rules");
  const [alerts, setAlerts] = useState<DemandAlert[]>([]);
  const [alertSettings, setAlertSettings] = useState<AlertSettings | null>(null);
  const [alertsPaused, setAlertsPaused] = useState<{ paused: boolean; reason: string | null } | null>(null);
  const [recipientDraft, setRecipientDraft] = useState("");
  const [taskFilter, setTaskFilter] = useState("open");

  const sendNow = useServerFn(runSignalFollowupsNow);
  const resume = useServerFn(resumeSignalFollowups);
  const sendAlertsNow = useServerFn(runDemandAlertsNow);
  const resumeAlerts = useServerFn(resumeDemandAlerts);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [wf, tk, em, rn, co, jl, al, as_, ajl] = await Promise.all([
      (supabase.from("prospect_signal_workflows") as any)
        .select("*")
        .order("sort_order", { ascending: true }),
      (supabase.from("prospect_signal_tasks") as any)
        .select("*")
        .order("due_at", { ascending: true })
        .limit(400),
      (supabase.from("prospect_signal_emails") as any)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(300),
      (supabase.from("prospect_workflow_runs") as any)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(150),
      (supabase.from("prospect_companies") as any).select("id, name").limit(2000),
      (supabase.from("job_leases") as any)
        .select("paused, pause_reason")
        .eq("job_name", "prospect_signal_followups")
        .maybeSingle(),
      (supabase.from("demand_alerts") as any)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200),
      (supabase.from("demand_alert_settings") as any).select("*").eq("id", true).maybeSingle(),
      (supabase.from("job_leases") as any)
        .select("paused, pause_reason")
        .eq("job_name", "demand_priority_alerts")
        .maybeSingle(),
    ]);

    const err = wf.error || tk.error || em.error || rn.error || co.error;
    if (err) setMsg(err.message);

    setWorkflows((wf.data ?? []) as SignalWorkflow[]);
    setTasks((tk.data ?? []) as SignalTask[]);
    setEmails((em.data ?? []) as SignalEmail[]);
    setRuns((rn.data ?? []) as WorkflowRun[]);
    setCompanies(
      Object.fromEntries((((co.data ?? []) as CompanyLite[]) || []).map((c) => [c.id, c.name])),
    );
    setPaused(
      jl.data ? { paused: !!(jl.data as any).paused, reason: (jl.data as any).pause_reason } : null,
    );
    setAlerts((al.data ?? []) as DemandAlert[]);
    if (as_.data) setAlertSettings(as_.data as AlertSettings);
    setAlertsPaused(
      ajl.data ? { paused: !!(ajl.data as any).paused, reason: (ajl.data as any).pause_reason } : null,
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const patchWorkflow = async (id: string, changes: Partial<SignalWorkflow>) => {
    setWorkflows((prev) => prev.map((w) => (w.id === id ? { ...w, ...changes } : w)));
    const { error } = await (supabase.from("prospect_signal_workflows") as any)
      .update(changes)
      .eq("id", id);
    if (error) setMsg(error.message);
  };

  const addWorkflow = async () => {
    const { data, error } = await (supabase.from("prospect_signal_workflows") as any)
      .insert({
        name: "New routing rule",
        trigger_status: "open",
        enabled: false,
        task_title: "Follow up with {{company}} about {{service}}",
        task_due_days: 1,
        sort_order: (workflows.at(-1)?.sort_order ?? 0) + 10,
      })
      .select("*")
      .single();
    if (error) {
      setMsg(error.message);
      return;
    }
    setWorkflows((prev) => [...prev, data as SignalWorkflow]);
  };

  const removeWorkflow = async (id: string) => {
    const { error } = await (supabase.from("prospect_signal_workflows") as any).delete().eq("id", id);
    if (error) {
      setMsg(error.message);
      return;
    }
    setWorkflows((prev) => prev.filter((w) => w.id !== id));
  };

  const patchTask = async (id: string, changes: Partial<SignalTask>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...changes } : t)));
    const { error } = await (supabase.from("prospect_signal_tasks") as any).update(changes).eq("id", id);
    if (error) setMsg(error.message);
  };

  const patchEmail = async (id: string, changes: Partial<SignalEmail>) => {
    setEmails((prev) => prev.map((e) => (e.id === id ? { ...e, ...changes } : e)));
    const { error } = await (supabase.from("prospect_signal_emails") as any)
      .update(changes)
      .eq("id", id);
    if (error) setMsg(error.message);
  };

  const drainQueue = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await sendNow({});
      setMsg(
        res.ran
          ? `Queue run finished — ${res.sent} sent, ${res.failed} failed, ${res.suppressed} skipped.`
          : `Nothing sent: ${res.reason ?? "queue is idle"}`,
      );
      await refresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const unpause = async () => {
    setBusy(true);
    try {
      await resume({});
      await refresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const patchAlertSettings = async (changes: Partial<AlertSettings>) => {
    setAlertSettings((prev) => (prev ? { ...prev, ...changes } : prev));
    const { error } = await (supabase.from("demand_alert_settings") as any)
      .update(changes)
      .eq("id", true);
    if (error) setMsg(error.message);
  };

  const patchAlert = async (id: string, changes: Partial<DemandAlert>) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, ...changes } : a)));
    const { error } = await (supabase.from("demand_alerts") as any).update(changes).eq("id", id);
    if (error) setMsg(error.message);
  };

  const drainAlerts = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await sendAlertsNow({});
      setMsg(
        res.ran
          ? `Alert run finished — ${res.sent} sent, ${res.failed} failed.`
          : `Nothing sent: ${res.reason ?? "no alerts waiting"}`,
      );
      await refresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const unpauseAlerts = async () => {
    setBusy(true);
    try {
      await resumeAlerts({});
      await refresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const toggleWatchedService = (value: string) => {
    if (!alertSettings) return;
    const next = alertSettings.priority_services.includes(value)
      ? alertSettings.priority_services.filter((v) => v !== value)
      : [...alertSettings.priority_services, value];
    void patchAlertSettings({ priority_services: next });
  };

  const addRecipient = () => {
    const email = recipientDraft.trim().toLowerCase();
    if (!alertSettings || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setMsg("Enter a valid email address for the alert.");
      return;
    }
    if (alertSettings.recipients.includes(email)) return;
    setRecipientDraft("");
    void patchAlertSettings({ recipients: [...alertSettings.recipients, email] });
  };

  const pendingAlertCount = alerts.filter((a) => a.email_status === "pending").length;
  const newAlertCount = alerts.filter((a) => !a.acknowledged_at).length;

  const visibleTasks = useMemo(
    () => (taskFilter === "all" ? tasks : tasks.filter((t) => t.status === taskFilter)),
    [tasks, taskFilter],
  );
  const pendingCount = emails.filter((e) => e.status === "pending").length;
  const openTaskCount = tasks.filter((t) => t.status === "open").length;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Crown className="h-3.5 w-3.5 text-primary" /> Owner only
        </div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Signal Workflows</h1>
        <p className="max-w-3xl text-sm text-silver-dim">
          When you mark a prospect request <strong className="text-silver-bright">open</strong>,{" "}
          <strong className="text-silver-bright">pitched</strong>,{" "}
          <strong className="text-silver-bright">won</strong> or{" "}
          <strong className="text-silver-bright">lost</strong> in the{" "}
          <Link to="/admin/prospects" className="text-primary underline-offset-4 hover:underline">
            Prospect Finder
          </Link>
          , these rules fire automatically: the company moves to the right pipeline stage, a dated task
          opens, and the follow-up email is queued from your verified sending address. Use{" "}
          <code className="text-silver-bright">{"{{company}}"}</code>,{" "}
          <code className="text-silver-bright">{"{{service}}"}</code> and{" "}
          <code className="text-silver-bright">{"{{contact}}"}</code> anywhere in the wording.
        </p>
      </header>

      {msg && (
        <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-silver-bright">
          {msg}
        </div>
      )}

      {paused?.paused && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          <span>Follow-up sending is paused: {paused.reason ?? "manually parked"}.</span>
          <button type="button" onClick={unpause} disabled={busy} className={btn}>
            <Play className="h-4 w-4" /> Resume sending
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["rules", `Routing rules (${workflows.length})`],
            ["alerts", `Priority alerts (${newAlertCount} new)`],
            ["tasks", `Tasks (${openTaskCount} open)`],
            ["emails", `Follow-up emails (${pendingCount} queued)`],
            ["runs", `Activity (${runs.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-full border px-4 py-2 text-sm transition ${
              tab === key
                ? "border-primary/50 bg-primary/10 text-primary"
                : "border-white/10 bg-white/[0.03] text-silver-dim hover:text-silver-bright"
            }`}
          >
            {label}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={drainQueue} disabled={busy} className={btn}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send queued
            follow-ups
          </button>
          {tab === "rules" && (
            <button type="button" onClick={addWorkflow} className={btn}>
              <Plus className="h-4 w-4" /> New rule
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-silver-dim">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading workflows…
        </div>
      ) : tab === "rules" ? (
        <div className="space-y-4">
          {workflows.length === 0 && (
            <p className="text-sm text-silver-dim">No rules yet — add one to start routing requests.</p>
          )}
          {workflows.map((w) => (
            <article key={w.id} className="lux-plate space-y-4 rounded-2xl p-5">
              <div className="flex flex-wrap items-center gap-3">
                <RouteIcon className="h-4 w-4 text-primary" />
                <input
                  value={w.name}
                  onChange={(e) => patchWorkflow(w.id, { name: e.target.value })}
                  aria-label="Rule name"
                  className={`${field} max-w-sm`}
                />
                <label className="flex items-center gap-2 text-xs text-silver-dim">
                  <input
                    type="checkbox"
                    checked={w.enabled}
                    onChange={(e) => patchWorkflow(w.id, { enabled: e.target.checked })}
                  />
                  Active
                </label>
                <button
                  type="button"
                  onClick={() => removeWorkflow(w.id)}
                  aria-label={`Delete rule ${w.name}`}
                  className="ml-auto rounded-full border border-white/10 p-2 text-silver-dim transition hover:border-rose-400/40 hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <label className="space-y-1 text-xs text-silver-dim">
                  When a request is marked
                  <select
                    value={w.trigger_status}
                    onChange={(e) => patchWorkflow(w.id, { trigger_status: e.target.value })}
                    className={field}
                  >
                    {WORKFLOW_TRIGGERS.map((t) => (
                      <option key={t.value} value={t.value} className="bg-[#0d1016]">
                        {t.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs text-silver-dim">
                  Only for this service
                  <select
                    value={w.service ?? ""}
                    onChange={(e) => patchWorkflow(w.id, { service: e.target.value || null })}
                    className={field}
                  >
                    <option value="" className="bg-[#0d1016]">
                      Any service
                    </option>
                    {DEMAND_SERVICES.map((s) => (
                      <option key={s.value} value={s.value} className="bg-[#0d1016]">
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs text-silver-dim">
                  Move company to pipeline stage
                  <select
                    value={w.pipeline_status ?? ""}
                    onChange={(e) => patchWorkflow(w.id, { pipeline_status: e.target.value || null })}
                    className={field}
                  >
                    <option value="" className="bg-[#0d1016]">
                      Leave the stage alone
                    </option>
                    {PROSPECT_STATUSES.map((s) => (
                      <option key={s.value} value={s.value} className="bg-[#0d1016]">
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <label className="space-y-1 text-xs text-silver-dim md:col-span-2">
                  Task to open
                  <input
                    value={w.task_title ?? ""}
                    placeholder="Leave blank to skip the task"
                    onChange={(e) => patchWorkflow(w.id, { task_title: e.target.value || null })}
                    className={field}
                  />
                </label>
                <label className="space-y-1 text-xs text-silver-dim">
                  Due in (days)
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={w.task_due_days}
                    onChange={(e) =>
                      patchWorkflow(w.id, { task_due_days: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className={field}
                  />
                </label>
                <label className="space-y-1 text-xs text-silver-dim md:col-span-3">
                  Task notes
                  <textarea
                    rows={2}
                    value={w.task_details ?? ""}
                    onChange={(e) => patchWorkflow(w.id, { task_details: e.target.value || null })}
                    className={field}
                  />
                </label>
              </div>

              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-silver-dim">
                    <Mail className="h-3.5 w-3.5 text-primary" /> Follow-up email
                  </span>
                  <label className="flex items-center gap-2 text-xs text-silver-dim">
                    <input
                      type="checkbox"
                      checked={w.email_enabled}
                      onChange={(e) => patchWorkflow(w.id, { email_enabled: e.target.checked })}
                    />
                    Send it
                  </label>
                  <label className="flex items-center gap-2 text-xs text-silver-dim">
                    Wait
                    <input
                      type="number"
                      min={0}
                      max={720}
                      value={w.email_delay_hours}
                      onChange={(e) =>
                        patchWorkflow(w.id, {
                          email_delay_hours: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-20 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-sm text-silver-bright focus:border-primary/40 focus:outline-none"
                    />
                    hours
                  </label>
                </div>
                <input
                  value={w.email_subject ?? ""}
                  placeholder="Subject line"
                  onChange={(e) => patchWorkflow(w.id, { email_subject: e.target.value || null })}
                  aria-label="Email subject"
                  className={field}
                />
                <textarea
                  rows={5}
                  value={w.email_body ?? ""}
                  placeholder="Message body"
                  onChange={(e) => patchWorkflow(w.id, { email_body: e.target.value || null })}
                  aria-label="Email body"
                  className={field}
                />
              </div>
            </article>
          ))}
        </div>
      ) : tab === "alerts" ? (
        <div className="space-y-5">
          {alertsPaused?.paused && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
              <span>Alert emails are paused: {alertsPaused.reason ?? "manually parked"}.</span>
              <button type="button" onClick={unpauseAlerts} disabled={busy} className={btn}>
                <Play className="h-4 w-4" /> Resume alerts
              </button>
            </div>
          )}

          <article className="lux-plate space-y-4 rounded-2xl p-5">
            <div className="flex flex-wrap items-center gap-3">
              <BellRing className="h-4 w-4 text-primary" />
              <h2 className="text-sm uppercase tracking-[0.14em] text-silver-dim">Alert settings</h2>
              <button
                type="button"
                onClick={drainAlerts}
                disabled={busy || pendingAlertCount === 0}
                className={`${btn} ml-auto`}
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Send {pendingAlertCount} queued alert{pendingAlertCount === 1 ? "" : "s"}
              </button>
            </div>

            {alertSettings ? (
              <>
                <div className="grid gap-4 md:grid-cols-3">
                  <label className="flex items-center gap-2 text-sm text-silver-dim">
                    <input
                      type="checkbox"
                      checked={alertSettings.in_app_enabled}
                      onChange={(e) => void patchAlertSettings({ in_app_enabled: e.target.checked })}
                    />
                    In-app alerts
                  </label>
                  <label className="flex items-center gap-2 text-sm text-silver-dim">
                    <input
                      type="checkbox"
                      checked={alertSettings.email_enabled}
                      onChange={(e) => void patchAlertSettings({ email_enabled: e.target.checked })}
                    />
                    Team email alerts
                  </label>
                  <label className="space-y-1 text-xs text-silver-dim">
                    Priority bar (confidence %)
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={alertSettings.min_confidence}
                      onChange={(e) =>
                        void patchAlertSettings({
                          min_confidence: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                        })
                      }
                      className={field}
                    />
                  </label>
                </div>

                <label className="block space-y-1 text-xs text-silver-dim">
                  Alert subject line
                  <input
                    value={alertSettings.email_subject}
                    onChange={(e) => void patchAlertSettings({ email_subject: e.target.value })}
                    className={field}
                  />
                </label>

                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-[0.14em] text-silver-dim">
                    Always alert on these services, whatever the confidence
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {DEMAND_SERVICES.map((sv) => {
                      const on = alertSettings.priority_services.includes(sv.value);
                      return (
                        <button
                          key={sv.value}
                          type="button"
                          onClick={() => toggleWatchedService(sv.value)}
                          className={`${chip} ${
                            on
                              ? "border-primary/50 bg-primary/10 text-primary"
                              : "border-white/10 bg-white/[0.03] text-silver-dim hover:text-silver-bright"
                          }`}
                        >
                          {sv.short}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-[0.14em] text-silver-dim">
                    Team channel addresses
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {alertSettings.recipients.map((r) => (
                      <span key={r} className={`${chip} border-white/10 bg-white/[0.03] text-silver-bright`}>
                        {r}
                        <button
                          type="button"
                          aria-label={`Remove ${r}`}
                          onClick={() =>
                            void patchAlertSettings({
                              recipients: alertSettings.recipients.filter((x) => x !== r),
                            })
                          }
                          className="text-silver-dim transition hover:text-rose-300"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={recipientDraft}
                      onChange={(e) => setRecipientDraft(e.target.value)}
                      placeholder="alerts@yourteam.com"
                      aria-label="New alert recipient"
                      className={`${field} max-w-xs`}
                    />
                    <button type="button" onClick={addRecipient} className={btn}>
                      <Plus className="h-4 w-4" /> Add address
                    </button>
                  </div>
                  <p className="text-xs text-silver-dim">
                    Point these at your shared inbox or a channel forwarding address so the whole team
                    sees the request the moment it lands.
                  </p>
                </div>
              </>
            ) : (
              <p className="text-sm text-silver-dim">Alert settings are still loading.</p>
            )}
          </article>

          <div className="space-y-3">
            {alerts.length === 0 && (
              <p className="text-sm text-silver-dim">
                No priority alerts yet. They fire the moment an open request clears the bar above.
              </p>
            )}
            {alerts.map((a) => (
              <article key={a.id} className="lux-plate space-y-2 rounded-2xl p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Radio
                    className={`h-4 w-4 ${a.acknowledged_at ? "text-silver-dim" : "text-primary"}`}
                  />
                  <span className="text-sm text-silver-bright">{a.company_name}</span>
                  <span className={`${chip} border-primary/40 bg-primary/10 text-primary`}>
                    {DEMAND_SERVICE_LABEL[a.service] ?? a.service}
                  </span>
                  {a.confidence != null && (
                    <span className={`${chip} border-white/10 bg-white/[0.03] text-silver-dim`}>
                      {a.confidence}% likely
                    </span>
                  )}
                  <span className={`${chip} ${emailStateTone(a.email_status)}`}>
                    email {a.email_status}
                  </span>
                  {a.in_app_sent && (
                    <span className={`${chip} border-white/10 bg-white/[0.03] text-silver-dim`}>
                      in-app sent
                    </span>
                  )}
                  <span className="ml-auto text-xs text-silver-dim">{shortDate(a.created_at)}</span>
                </div>
                {a.summary && <p className="text-xs text-silver-dim">{a.summary}</p>}
                <p className="text-xs text-silver-dim">{a.reason}</p>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  {a.prospect_id && (
                    <Link
                      to="/admin/prospects/$id"
                      params={{ id: a.prospect_id }}
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      Open company
                    </Link>
                  )}
                  {a.contact_email && (
                    <a href={`mailto:${a.contact_email}`} className="text-primary underline-offset-4 hover:underline">
                      {a.contact_email}
                    </a>
                  )}
                  {a.contact_phone && (
                    <a href={`tel:${a.contact_phone}`} className="text-primary underline-offset-4 hover:underline">
                      {a.contact_phone}
                    </a>
                  )}
                  {!a.acknowledged_at ? (
                    <button
                      type="button"
                      onClick={() => void patchAlert(a.id, { acknowledged_at: new Date().toISOString() })}
                      className={btn}
                    >
                      <CheckCircle2 className="h-4 w-4" /> I'm on it
                    </button>
                  ) : (
                    <span className="text-silver-dim">Handled {shortDate(a.acknowledged_at)}</span>
                  )}
                  {(a.email_status === "failed" || a.email_status === "skipped") && (
                    <button
                      type="button"
                      onClick={() => void patchAlert(a.id, { email_status: "pending", attempts: 0, error: null })}
                      className={btn}
                    >
                      <Send className="h-4 w-4" /> Queue email
                    </button>
                  )}
                </div>
                {a.error && <p className="text-xs text-rose-300">{a.error}</p>}
              </article>
            ))}
          </div>
        </div>
      ) : tab === "tasks" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={taskFilter}
              onChange={(e) => setTaskFilter(e.target.value)}
              aria-label="Filter tasks"
              className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-silver-bright focus:border-primary/40 focus:outline-none"
            >
              <option value="open" className="bg-[#0d1016]">Open</option>
              <option value="done" className="bg-[#0d1016]">Done</option>
              <option value="skipped" className="bg-[#0d1016]">Skipped</option>
              <option value="all" className="bg-[#0d1016]">All</option>
            </select>
            <span className="text-xs text-silver-dim">{visibleTasks.length} shown</span>
          </div>
          {visibleTasks.length === 0 && (
            <p className="text-sm text-silver-dim">Nothing here yet.</p>
          )}
          {visibleTasks.map((t) => (
            <article
              key={t.id}
              className="lux-plate flex flex-wrap items-start gap-3 rounded-2xl p-4"
            >
              <CalendarClock className="mt-0.5 h-4 w-4 text-primary" />
              <div className="min-w-[240px] flex-1 space-y-1">
                <p className="text-sm text-silver-bright">{t.title}</p>
                {t.details && <p className="text-xs text-silver-dim">{t.details}</p>}
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-silver-dim">
                  <span className={`${chip} ${taskTone(t)}`}>{dueLabel(t.due_at)}</span>
                  {t.trigger_status && (
                    <span className={`${chip} border-white/10 bg-white/[0.03] text-silver-dim`}>
                      {WORKFLOW_TRIGGER_LABEL[t.trigger_status] ?? t.trigger_status}
                    </span>
                  )}
                  <Link
                    to="/admin/prospects/$id"
                    params={{ id: t.prospect_id }}
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    {companies[t.prospect_id] ?? "Open company"}
                  </Link>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    patchTask(t.id, { status: "done", completed_at: new Date().toISOString() })
                  }
                  disabled={t.status === "done"}
                  className={btn}
                >
                  <CheckCircle2 className="h-4 w-4" /> Done
                </button>
                <button
                  type="button"
                  onClick={() => patchTask(t.id, { status: "skipped" })}
                  disabled={t.status === "skipped"}
                  className={btn}
                >
                  <XCircle className="h-4 w-4" /> Skip
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : tab === "emails" ? (
        <div className="space-y-3">
          {emails.length === 0 && <p className="text-sm text-silver-dim">No follow-ups queued yet.</p>}
          {emails.map((e) => (
            <article key={e.id} className="lux-plate space-y-2 rounded-2xl p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`${chip} ${emailStateTone(e.status)}`}>{e.status}</span>
                <span className="text-sm text-silver-bright">{e.subject}</span>
                <span className="text-xs text-silver-dim">→ {e.to_email}</span>
                <span className="ml-auto text-xs text-silver-dim">
                  {e.status === "sent" ? `Sent ${shortDate(e.sent_at)}` : `Sends ${shortDate(e.send_after)}`}
                </span>
              </div>
              <p className="whitespace-pre-wrap text-xs text-silver-dim">{e.body}</p>
              {e.error && <p className="text-xs text-rose-300">{e.error}</p>}
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to="/admin/prospects/$id"
                  params={{ id: e.prospect_id }}
                  className="text-xs text-primary underline-offset-4 hover:underline"
                >
                  {companies[e.prospect_id] ?? "Open company"}
                </Link>
                {e.status === "pending" && (
                  <button
                    type="button"
                    onClick={() => patchEmail(e.id, { status: "cancelled" })}
                    className={btn}
                  >
                    <XCircle className="h-4 w-4" /> Cancel
                  </button>
                )}
                {(e.status === "failed" || e.status === "cancelled") && (
                  <button
                    type="button"
                    onClick={() =>
                      patchEmail(e.id, {
                        status: "pending",
                        attempts: 0,
                        error: null,
                        send_after: new Date().toISOString(),
                      })
                    }
                    className={btn}
                  >
                    <Send className="h-4 w-4" /> Queue again
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {runs.length === 0 && <p className="text-sm text-silver-dim">No routing activity yet.</p>}
          {runs.map((r) => (
            <article
              key={r.id}
              className="lux-plate flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 text-sm"
            >
              <span className={`${chip} border-white/10 bg-white/[0.03] text-silver-dim`}>
                {WORKFLOW_TRIGGER_LABEL[r.trigger_status] ?? r.trigger_status}
              </span>
              <span className="text-silver-bright">
                {r.prospect_id ? (companies[r.prospect_id] ?? "Company") : "Company"}
              </span>
              <span className="text-xs text-silver-dim">
                {(r.actions ?? [])
                  .map((a) =>
                    a.type === "pipeline"
                      ? `moved to ${PROSPECT_STATUS_LABEL[a.to ?? ""] ?? a.to}`
                      : a.type === "task"
                        ? `task: ${a.title}`
                        : `email: ${a.subject}`,
                  )
                  .join(" · ")}
              </span>
              <span className="ml-auto text-xs text-silver-dim">{shortDate(r.created_at)}</span>
            </article>
          ))}
        </div>
      )}

      <p className="text-xs text-silver-dim">
        Service labels come from your demand catalog ({DEMAND_SERVICE_LABEL["crm"]}, and the rest).
        Queued follow-ups also send automatically on the hourly schedule.
      </p>
    </div>
  );
}
