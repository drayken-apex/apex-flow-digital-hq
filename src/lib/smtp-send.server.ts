import nodemailer from "nodemailer";
import type { RawSendArgs, RawSendResult } from "./email-raw-send.server";

/**
 * SMTP has no universal idempotency API. Record intent before delivery and never
 * blindly resend an ambiguous outcome after a process crash or network failure.
 */
export async function sendSmtpEmail(args: RawSendArgs, dependencies?: { admin: any; transport: Pick<ReturnType<typeof nodemailer.createTransport>, "sendMail" | "close"> }): Promise<RawSendResult> {
  const host = process.env.APEX_SMTP_HOST;
  const from = process.env.APEX_MAIL_FROM;
  if (!host || !from) throw new Error("Configure APEX_SMTP_HOST and APEX_MAIL_FROM before sending mail");
  const admin = dependencies?.admin ?? (await import("@/integrations/supabase/client.server")).supabaseAdmin;
  const recipient = args.to.trim().toLowerCase();
  const { data: suppressed, error: suppressionError } = await admin.from("suppressed_emails").select("email").eq("email", recipient).maybeSingle();
  if (suppressionError) throw new Error("Could not verify email suppression; delivery stopped");
  if (suppressed) return { sent: false, reason: "recipient_suppressed" };

  const { error: claimError } = await admin.from("apex_mail_deliveries").insert({
    idempotency_key: args.idempotencyKey, recipient, state: "sending", label: args.label,
  });
  if (claimError) {
    if (claimError.code !== "23505") throw new Error(`Mail ledger unavailable: ${claimError.message}`);
    const { data: previous, error } = await admin.from("apex_mail_deliveries").select("recipient,state").eq("idempotency_key", args.idempotencyKey).single();
    if (!error && previous?.recipient === recipient && previous.state === "sent") return { sent: true };
    throw new Error("This delivery is already in progress or has an uncertain outcome; review its mail ledger before retrying");
  }

  const transport = dependencies?.transport ?? nodemailer.createTransport({
    host, port: Number(process.env.APEX_SMTP_PORT || 587),
    secure: process.env.APEX_SMTP_SECURE === "true",
    requireTLS: process.env.APEX_SMTP_SECURE !== "true",
    auth: process.env.APEX_SMTP_USER ? { user: process.env.APEX_SMTP_USER, pass: process.env.APEX_SMTP_PASSWORD } : undefined,
    connectionTimeout: 20_000, greetingTimeout: 20_000, socketTimeout: 60_000,
  });
  try {
    const result = await transport.sendMail({
      from, to: recipient, subject: args.subject, html: args.html, text: args.text, replyTo: args.replyTo,
    });
    if (!result.accepted?.length) throw new Error("SMTP did not accept the recipient");
    const { error } = await admin.from("apex_mail_deliveries").update({ state: "sent", message_id: result.messageId, updated_at: new Date().toISOString() }).eq("idempotency_key", args.idempotencyKey);
    if (error) throw new Error("SMTP accepted the message but recording delivery failed; do not resend automatically");
    return { sent: true };
  } catch (error) {
    await admin.from("apex_mail_deliveries").update({ state: "uncertain", error: String(error).slice(0, 500), updated_at: new Date().toISOString() }).eq("idempotency_key", args.idempotencyKey);
    throw error;
  } finally {
    transport.close();
  }
}
