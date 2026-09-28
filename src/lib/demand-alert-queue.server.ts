// Sends the internal team alert for open, high-priority demand requests.
// Server-only: service-role client plus the verified sending domain.

import { sendRawEmail } from "./email-raw-send.server";

const SITE_NAME = "Apex Flow Solutions";
const SENDER_DOMAIN = "notify.apexflowsolutions.org";
const FROM_ADDRESS = `Apex Alerts <alerts@${SENDER_DOMAIN}>`;
const FALLBACK_RECIPIENT = "drayken@apexflowsolutions.org";

const JOB_NAME = "demand_priority_alerts";
const LEASE_SECONDS = 120;
const BATCH_LIMIT = 25;
const MAX_ATTEMPTS = 3;

export type AlertQueueResult = {
  ran: boolean;
  reason?: string;
  candidates: number;
  sent: number;
  failed: number;
};

const escapeHtml = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const serviceLabel = (v: string) => v.replace(/_/g, " ");

function fill(template: string, alert: Record<string, any>) {
  return template
    .replace(/\{\{company\}\}/g, String(alert.company_name ?? "a company"))
    .replace(/\{\{service\}\}/g, serviceLabel(String(alert.service ?? "")))
    .replace(/\{\{confidence\}\}/g, alert.confidence == null ? "n/a" : `${alert.confidence}%`);
}

function renderAlert(alert: Record<string, any>, origin: string) {
  const rows: Array<[string, string]> = [
    ["Company", String(alert.company_name ?? "—")],
    ["Asking for", serviceLabel(String(alert.service ?? "—"))],
    ["Confidence", alert.confidence == null ? "—" : `${alert.confidence}%`],
    ["Why it's priority", String(alert.reason ?? "—")],
    ["Contact email", String(alert.contact_email ?? "—")],
    ["Contact phone", String(alert.contact_phone ?? "—")],
  ];
  const table = rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;font-size:12px;color:#6b7280;white-space:nowrap">${escapeHtml(k)}</td><td style="padding:6px 0;font-size:14px;color:#1f2430"><strong>${escapeHtml(v)}</strong></td></tr>`,
    )
    .join("");
  const summary = alert.summary
    ? `<p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#1f2430">${escapeHtml(String(alert.summary))}</p>`
    : "";

  const html = `<!doctype html><html><body style="margin:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:28px 24px">
  <p style="margin:0 0 6px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#8a6a12">Priority demand request</p>
  <h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;color:#111827">${escapeHtml(String(alert.company_name ?? "New request"))} is asking for ${escapeHtml(serviceLabel(String(alert.service ?? "")))}</h1>
  ${summary}
  <table style="border-collapse:collapse;margin:0 0 22px">${table}</table>
  <a href="${origin}/admin/prospects" style="display:inline-block;background:#c8a24a;color:#111111;text-decoration:none;font-size:14px;padding:11px 20px;border-radius:999px">Open the request in Prospect Finder</a>
  <div style="margin-top:26px;border-top:1px solid #e6e8ee;padding-top:14px;font-size:12px;line-height:1.6;color:#6b7280">
    Internal alert · ${SITE_NAME} · apexflowsolutions.org
  </div>
</div></body></html>`;

  const text = [
    `Priority demand request`,
    `${alert.company_name} — ${serviceLabel(String(alert.service ?? ""))}`,
    alert.summary ? String(alert.summary) : "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    `${origin}/admin/prospects`,
  ]
    .filter(Boolean)
    .join("\n");

  return { html, text };
}

/**
 * Sends one bounded batch of queued priority alerts to the team.
 * Guards: database lease against overlapping runs, per-row claim before send,
 * and a hard attempt cap.
 */
export async function runDemandAlertQueue(options?: {
  ignoreLease?: boolean;
  origin?: string;
}): Promise<AlertQueueResult> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const admin = supabaseAdmin as any;
  const origin = options?.origin ?? "https://www.apexflowsolutions.org";
  const empty: AlertQueueResult = { ran: false, candidates: 0, sent: 0, failed: 0 };

  if (!options?.ignoreLease) {
    const { data: lease, error: leaseErr } = await admin.rpc("acquire_job_lease", {
      _job: JOB_NAME,
      _seconds: LEASE_SECONDS,
    });
    if (leaseErr) return { ...empty, reason: leaseErr.message };
    if (!lease) return { ...empty, reason: "Another run is in progress, or alerts are paused" };
  }

  const { data: settings } = await admin
    .from("demand_alert_settings")
    .select("email_enabled, recipients, email_subject")
    .eq("id", true)
    .maybeSingle();

  if (settings && settings.email_enabled === false) {
    return { ...empty, ran: true, reason: "Team alert emails are switched off" };
  }

  const recipients: string[] = ((settings?.recipients ?? []) as string[])
    .map((r) => String(r).trim().toLowerCase())
    .filter(Boolean);
  if (recipients.length === 0) recipients.push(FALLBACK_RECIPIENT);

  const { data: pending, error } = await admin
    .from("demand_alerts")
    .select("id, signal_id, company_name, service, confidence, reason, summary, contact_email, contact_phone, attempts")
    .eq("email_status", "pending")
    .lt("attempts", MAX_ATTEMPTS)
    .order("created_at", { ascending: true })
    .limit(BATCH_LIMIT);

  if (error) return { ...empty, ran: true, reason: error.message };

  const rows = (pending ?? []) as Array<Record<string, any>>;
  if (!rows.length) return { ...empty, ran: true };

  const subjectTemplate =
    (settings?.email_subject as string) || "Priority request: {{company}} needs {{service}}";

  let sent = 0;
  let failed = 0;

  for (const row of rows) {
    // Claim first so a crash mid-send can never double-deliver.
    const { data: claimed, error: claimErr } = await admin
      .from("demand_alerts")
      .update({ email_status: "sending", attempts: (row.attempts ?? 0) + 1 })
      .eq("id", row.id)
      .eq("email_status", "pending").select("id").maybeSingle();
    if (claimErr || !claimed) continue;

    const subject = fill(subjectTemplate, row);
    const { html, text } = renderAlert(row, origin);
    let rowFailed: string | null = null;

    for (const recipient of recipients) {
      const messageId = crypto.randomUUID();

      const logSend = async (status: string, errorMessage?: string) => {
        const { error: logErr } = await admin.from("email_send_log").insert({
          message_id: messageId,
          template_name: "demand-priority-alert",
          recipient_email: recipient,
          status,
          error_message: errorMessage ?? null,
        });
        if (logErr) {
          console.error("Failed to record alert email history", {
            code: logErr.code,
            message: logErr.message,
          });
        }
      };

      try {
        const result = await sendRawEmail({
          to: recipient,
          from: FROM_ADDRESS,
          subject,
          html,
          text,
          label: "demand-priority-alert",
          idempotencyKey: `demand-alert-${row.id}-${recipient}`,
        });
        await logSend(result.sent ? "sent" : "suppressed", result.sent ? undefined : "Recipient previously unsubscribed or bounced");
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        rowFailed = message;
        await logSend("failed", message.slice(0, 1000));
      }
    }

    if (rowFailed) {
      failed += 1;
      const attempts = (row.attempts ?? 0) + 1;
      await admin
        .from("demand_alerts")
        .update({
          email_status: attempts >= MAX_ATTEMPTS ? "failed" : "pending",
          error: rowFailed.slice(0, 400),
        })
        .eq("id", row.id);
      continue;
    }

    sent += 1;
    await admin
      .from("demand_alerts")
      .update({ email_status: "sent", sent_at: new Date().toISOString(), error: null })
      .eq("id", row.id);
  }

  // Everything failed: park the job so the schedule stops hammering it.
  if (sent === 0 && failed >= rows.length) {
    await admin.from("job_leases").upsert(
      {
        job_name: JOB_NAME,
        locked_until: new Date().toISOString(),
        paused: true,
        pause_reason: "Every priority alert in the last batch failed to queue",
      },
      { onConflict: "job_name" },
    );
  } else {
    await admin
      .from("job_leases")
      .update({ locked_until: new Date().toISOString() })
      .eq("job_name", JOB_NAME);
  }

  return { ran: true, candidates: rows.length, sent, failed };
}
