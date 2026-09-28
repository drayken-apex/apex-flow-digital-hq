// Server-only transport for emails whose HTML is composed at send time
// (owner-edited account copy, outreach bodies, internal alerts). Templates that
// live in the registry go through sendTemplateEmail instead.
//
// Delivery, retries, rate limits, suppression and the unsubscribe footer are
// handled by Lovable's managed email API.

import { EmailAPIError, sendLovableEmail } from '@lovable.dev/email-js'

export const SITE_NAME = 'Apex Flow Solutions'
export const SENDER_DOMAIN = 'notify.apexflowsolutions.org'
export const FROM_DOMAIN = 'apexflowsolutions.org'

export type RawSendResult =
  | { sent: true }
  | { sent: false; reason: 'recipient_suppressed' }

export interface RawSendArgs {
  to: string
  /** Full From header, e.g. `Apex Alerts <alerts@notify.apexflowsolutions.org>`. */
  from: string
  subject: string
  html: string
  text: string
  /** Short identifier for this kind of email, used in delivery logs. */
  label: string
  idempotencyKey: string
  replyTo?: string
}

/**
 * Sends one already-rendered email. A suppressed recipient is an expected
 * outcome ({ sent: false }); every other failure throws (EmailAPIError exposes
 * .code, .status and .retryAfterSeconds).
 */
export async function sendRawEmail(args: RawSendArgs): Promise<RawSendResult> {
  if (process.env.APEX_SMTP_HOST) {
    const { sendSmtpEmail } = await import("./smtp-send.server");
    return sendSmtpEmail(args);
  }
  if (process.env.APEX_ALLOW_LOVABLE_EMAIL !== "true") throw new Error("Email is unavailable: configure APEX_SMTP_HOST and APEX_MAIL_FROM");
  const apiKey = process.env['LOVABLE_API_KEY']
  if (!apiKey) {
    throw new Error('LOVABLE_API_KEY is not configured')
  }

  try {
    await sendLovableEmail(
      {
        to: args.to,
        from: args.from,
        sender_domain: SENDER_DOMAIN,
        subject: args.subject,
        html: args.html,
        text: args.text,
        purpose: 'transactional',
        label: args.label,
        idempotency_key: args.idempotencyKey,
        reply_to: args.replyTo,
      },
      { apiKey, sendUrl: process.env['LOVABLE_SEND_URL'] },
    )
  } catch (error) {
    if (error instanceof EmailAPIError && error.code === 'recipient_suppressed') {
      return { sent: false, reason: 'recipient_suppressed' }
    }
    throw error
  }

  return { sent: true }
}
