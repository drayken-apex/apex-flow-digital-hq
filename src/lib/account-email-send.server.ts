import { loadAccountEmailCopyForRole, renderAccountEmail } from "./account-email-copy.server";
import { instrumentTrackedEmail } from "./email-tracking.server";

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrator",
  manager: "Manager",
  employee: "Team member",
  partner: "Partner",
  customer: "Client",
};

const SITE_NAME = "Apex Flow Solutions";
const SENDER_DOMAIN = "notify.apexflowsolutions.org";
const FROM_DOMAIN = "apexflowsolutions.org";

/**
 * Delivers the branded password setup email through the app email queue using
 * the owner-editable copy — the same render the owner previews before sending.
 */
export async function sendAccountSetupEmail(args: {
  email: string;
  fullName?: string | null;
  role: string;
  position?: string | null;
  actionUrl: string;
}): Promise<{ queued: boolean; reason?: string }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const recipient = args.email.toLowerCase();

  const { data: suppressed } = await (supabaseAdmin.from("suppressed_emails") as any)
    .select("id")
    .eq("email", recipient)
    .maybeSingle();
  if (suppressed) return { queued: false, reason: "email_suppressed" };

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
  await (supabaseAdmin.from("email_send_log") as any).insert({
    message_id: messageId,
    template_name: "password-setup",
    recipient_email: recipient,
    status: "pending",
  });

  const { error } = await supabaseAdmin.rpc("enqueue_email" as any, {
    queue_name: "transactional_emails",
    payload: {
      message_id: messageId,
      to: recipient,
      from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
      sender_domain: SENDER_DOMAIN,
      subject,
      html: instrumentTrackedEmail(html, messageId),
      text,
      purpose: "transactional",
      label: "password-setup",
      idempotency_key: messageId,
      queued_at: new Date().toISOString(),
    },
  } as any);

  if (error) {
    await (supabaseAdmin.from("email_send_log") as any).insert({
      message_id: messageId,
      template_name: "password-setup",
      recipient_email: recipient,
      status: "failed",
      error_message: "Failed to enqueue account setup email",
    });
    return { queued: false, reason: "enqueue_failed" };
  }
  return { queued: true };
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
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const recipient = args.email.toLowerCase();

  const { data: suppressed } = await (supabaseAdmin.from("suppressed_emails") as any)
    .select("id")
    .eq("email", recipient)
    .maybeSingle();
  if (suppressed) return { queued: false, reason: "email_suppressed" };

  const messageId = crypto.randomUUID();
  await (supabaseAdmin.from("email_send_log") as any).insert({
    message_id: messageId,
    template_name: "password-setup-test",
    recipient_email: recipient,
    status: "pending",
  });

  const { error } = await supabaseAdmin.rpc("enqueue_email" as any, {
    queue_name: "transactional_emails",
    payload: {
      message_id: messageId,
      to: recipient,
      from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
      sender_domain: SENDER_DOMAIN,
      subject: args.subject,
      html: instrumentTrackedEmail(args.html, messageId),
      text: args.text,
      purpose: "transactional",
      label: "password-setup-test",
      idempotency_key: messageId,
      queued_at: new Date().toISOString(),
    },
  } as any);

  if (error) {
    await (supabaseAdmin.from("email_send_log") as any).insert({
      message_id: messageId,
      template_name: "password-setup-test",
      recipient_email: recipient,
      status: "failed",
      error_message: "Failed to enqueue test account setup email",
    });
    return { queued: false, reason: "enqueue_failed" };
  }
  return { queued: true };
}
