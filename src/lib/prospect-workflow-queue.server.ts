// Sends the follow-up emails that demand-signal workflows queued up.
// Server-only: uses the service-role client and the verified sending domain.

import { sendRawEmail } from "./email-raw-send.server";

const SITE_NAME = "Apex Flow Solutions";
const SENDER_DOMAIN = "notify.apexflowsolutions.org";
const FROM_ADDRESS = `Drayken at ${SITE_NAME} <drayken@${SENDER_DOMAIN}>`;

const BATCH_LIMIT = 20;
const LEASE_SECONDS = 240;
const JOB_NAME = "prospect_signal_followups";
const MAX_ATTEMPTS = 3;

export type QueueResult = {
  ran: boolean;
  reason?: string;
  candidates: number;
  sent: number;
  failed: number;
  suppressed: number;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderHtml(body: string) {
  const paragraphs = body
    .split(/\n{2,}/)
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#1f2430">${escapeHtml(p).replace(/\n/g, "<br />")}</p>`,
    )
    .join("");
  return `<!doctype html><html><body style="margin:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:28px 24px">
${paragraphs}
<div style="margin-top:28px;border-top:1px solid #e6e8ee;padding-top:16px;font-size:12px;line-height:1.6;color:#6b7280">
Drayken · ${SITE_NAME} · apexflowsolutions.org<br />Reply with &quot;stop&quot; and I won't email you again.
</div></div></body></html>`;
}

/**
 * Processes one bounded batch of queued follow-ups.
 *
 * Guards: a database lease keeps two runs from overlapping, the job can be
 * parked, each row is stamped the moment it is queued so a re-run never sends
 * twice, and attempts are capped.
 */
export async function runSignalEmailQueue(options?: { ignoreLease?: boolean }): Promise<QueueResult> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const admin = supabaseAdmin as any;

  const empty: QueueResult = { ran: false, candidates: 0, sent: 0, failed: 0, suppressed: 0 };

  if (!options?.ignoreLease) {
    const { data: lease, error: leaseErr } = await admin.rpc("acquire_job_lease", {
      _job: JOB_NAME,
      _seconds: LEASE_SECONDS,
    });
    if (leaseErr) return { ...empty, reason: leaseErr.message };
    if (!lease) return { ...empty, reason: "Another run is in progress, or sending is paused" };
  }

  const { data: pending, error } = await admin
    .from("prospect_signal_emails")
    .select("id, prospect_id, to_email, subject, body, attempts, signal_id, workflow_id")
    .eq("status", "pending")
    .lte("send_after", new Date().toISOString())
    .lt("attempts", MAX_ATTEMPTS)
    .order("send_after", { ascending: true })
    .limit(BATCH_LIMIT);

  if (error) return { ...empty, ran: true, reason: error.message };

  const rows = (pending ?? []) as Array<Record<string, any>>;
  if (!rows.length) return { ...empty, ran: true };

  let sent = 0;
  let failed = 0;
  let suppressed = 0;

  for (const row of rows) {
    const recipient = String(row.to_email).toLowerCase();
    const messageId = crypto.randomUUID();

    // Claim the row first so a crash mid-send can never double-deliver.
    const { data: claimed, error: claimErr } = await admin
      .from("prospect_signal_emails")
      .update({ status: "sending", attempts: (row.attempts ?? 0) + 1 })
      .eq("id", row.id)
      .eq("status", "pending").select("id").maybeSingle();
    if (claimErr || !claimed) continue;

    const logSend = async (status: string, errorMessage?: string) => {
      const { error: logErr } = await admin.from("email_send_log").insert({
        message_id: messageId,
        template_name: "prospect-signal-followup",
        recipient_email: recipient,
        status,
        error_message: errorMessage ?? null,
      });
      if (logErr) {
        console.error("Failed to record follow-up email history", {
          code: logErr.code,
          message: logErr.message,
        });
      }
    };

    let result: { sent: boolean } | null = null;
    let sendError: string | null = null;
    try {
      result = await sendRawEmail({
        to: recipient,
        from: FROM_ADDRESS,
        subject: String(row.subject),
        html: renderHtml(String(row.body)),
        text: String(row.body),
        label: "prospect-signal-followup",
        idempotencyKey: `signal-followup-${row.id}`,
      });
    } catch (err) {
      sendError = err instanceof Error ? err.message : String(err);
    }

    if (sendError || !result) {
      failed += 1;
      await logSend("failed", (sendError ?? "Send failed").slice(0, 1000));
      const attempts = (row.attempts ?? 0) + 1;
      await admin
        .from("prospect_signal_emails")
        .update({
          status: attempts >= MAX_ATTEMPTS ? "failed" : "pending",
          error: (sendError ?? "Send failed").slice(0, 400),
        })
        .eq("id", row.id);
      continue;
    }

    if (!result.sent) {
      suppressed += 1;
      await logSend("suppressed", "Recipient previously unsubscribed or bounced");
      await admin
        .from("prospect_signal_emails")
        .update({ status: "cancelled", error: "Recipient previously unsubscribed or bounced" })
        .eq("id", row.id);
      continue;
    }

    sent += 1;
    await logSend("sent");
    await admin
      .from("prospect_signal_emails")
      .update({ status: "sent", sent_at: new Date().toISOString(), error: null })
      .eq("id", row.id);
    await admin
      .from("prospect_companies")
      .update({ last_contacted_at: new Date().toISOString() })
      .eq("id", row.prospect_id);
  }

  // Everything failed: park the job so the scheduler stops hammering it.
  if (sent === 0 && failed >= rows.length && rows.length > 0) {
    await admin
      .from("job_leases")
      .upsert(
        {
          job_name: JOB_NAME,
          locked_until: new Date().toISOString(),
          paused: true,
          pause_reason: "Every follow-up in the last batch failed to queue",
        },
        { onConflict: "job_name" },
      );
  } else {
    await admin
      .from("job_leases")
      .update({ locked_until: new Date().toISOString() })
      .eq("job_name", JOB_NAME);
  }

  return { ran: true, candidates: rows.length, sent, failed, suppressed };
}
