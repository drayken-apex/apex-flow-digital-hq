import { loadAccountEmailCopyForRole, renderAccountEmail } from "./account-email-copy.server";
import { instrumentTrackedEmail } from "./email-tracking.server";
import { FROM_DOMAIN, SITE_NAME, sendRawEmail } from "./email-raw-send.server";

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrator",
  manager: "Manager",
  employee: "Team member",
  partner: "Partner",
  customer: "Client",
};

const FROM_ADDRESS = `${SITE_NAME} <noreply@${FROM_DOMAIN}>`;

async function logSend(args: {
  messageId: string;
  template: string;
  recipient: string;
  status: "sent" | "suppressed" | "failed";
  errorMessage?: string;
}) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await (supabaseAdmin.from("email_send_log") as any).insert({
    message_id: args.messageId,
    template_name: args.template,
    recipient_email: args.recipient,
    status: args.status,
    error_message: args.errorMessage ?? null,
  });
  if (error) {
    console.error("Failed to record account email history", {
      code: error.code,
      message: error.message,
    });
  }
}

/**
 * Delivers the branded password setup email using the owner-editable copy —
 * the same render the owner previews before sending.
 */
export async function sendAccountSetupEmail(args: {
  email: string;
  fullName?: string | null;
  role: string;
  position?: string | null;
  actionUrl: string;
}): Promise<{ queued: boolean; reason?: string }> {
  const recipient = args.email.toLowerCase();

  const copy = await loadAccountEmailCopyForRole(args.role);
  const { subject, html, text } = await renderAccountEmail({
    copy,
    mode: "set_password",
    email: recipient,
    fullName: args.fullName ?? undefined,
    roleLabel: ROLE_LABELS[args.role] ?? args.role,
    position: args.position ?? undefined,
    actionUrl: args.actionUrl,
  });

  const messageId = crypto.randomUUID();

  try {
    const result = await sendRawEmail({
      to: recipient,
      from: FROM_ADDRESS,
      subject,
      html: instrumentTrackedEmail(html, messageId),
      text,
      label: "password-setup",
      idempotencyKey: messageId,
    });

    if (!result.sent) {
      await logSend({
        messageId,
        template: "password-setup",
        recipient,
        status: "suppressed",
      });
      return { queued: false, reason: "email_suppressed" };
    }

    await logSend({ messageId, template: "password-setup", recipient, status: "sent" });
    return { queued: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await logSend({
      messageId,
      template: "password-setup",
      recipient,
      status: "failed",
      errorMessage: message.slice(0, 1000),
    });
    return { queued: false, reason: "send_failed" };
  }
}

/**
 * Delivers an already-rendered copy of the account setup email to a test
 * address. Nothing is created, reset, or role-assigned — this exists purely so
 * the owner can see the real email in a real inbox before sending it to a
 * worker or a client.
 */
export async function sendTestAccountEmail(args: {
  email: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ queued: boolean; reason?: string }> {
  const recipient = args.email.toLowerCase();
  const messageId = crypto.randomUUID();

  try {
    const result = await sendRawEmail({
      to: recipient,
      from: FROM_ADDRESS,
      subject: args.subject,
      html: instrumentTrackedEmail(args.html, messageId),
      text: args.text,
      label: "password-setup-test",
      idempotencyKey: messageId,
    });

    if (!result.sent) {
      await logSend({
        messageId,
        template: "password-setup-test",
        recipient,
        status: "suppressed",
      });
      return { queued: false, reason: "email_suppressed" };
    }

    await logSend({ messageId, template: "password-setup-test", recipient, status: "sent" });
    return { queued: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await logSend({
      messageId,
      template: "password-setup-test",
      recipient,
      status: "failed",
      errorMessage: message.slice(0, 1000),
    });
    return { queued: false, reason: "send_failed" };
  }
}
