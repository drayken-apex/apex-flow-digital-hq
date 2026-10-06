// Server-only transport for emails whose HTML is composed at send time
// (owner-edited account copy, outreach bodies, internal alerts). Templates that
// live in the registry go through sendTemplateEmail instead.
//
// The owned SMTP adapter handles suppression, idempotency, delivery state and
// ambiguous outcomes. Missing SMTP configuration fails closed.
import type { RawSendArgs, RawSendResult } from "./smtp-send.server";

export const SITE_NAME = "Apex Flow Solutions";
export const SENDER_DOMAIN = "notify.apexflowsolutions.org";
export const FROM_DOMAIN = "apexflowsolutions.org";

export type RawSendResult =
  | { sent: true }
  | { sent: false; reason: "recipient_suppressed" };

export interface RawSendArgs {
  to: string;
  /** Full From header, e.g. `Apex Alerts <alerts@notify.apexflowsolutions.org>`. */
  from: string;
  subject: string;
  html: string;
  text: string;
  /** Short identifier for this kind of email, used in delivery logs. */
  label: string;
  idempotencyKey: string;
  replyTo?: string;
}

/** Send one rendered email through the owned SMTP and delivery-ledger path. */
export async function sendRawEmail(args: RawSendArgs): Promise<RawSendResult> {
  const { sendSmtpEmail } = await import("./smtp-send.server");
  return sendSmtpEmail(args);
}
