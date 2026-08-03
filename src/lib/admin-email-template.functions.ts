import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isAccountEmailVariant, type AccountEmailVariant } from "./account-email-variants";

export type AccountEmailCopy = {
  /** Which variant this copy belongs to (default / worker / client / role:*). */
  variant: string;
  subject: string;
  heading: string;
  intro: string;
  buttonLabel: string;
  closing: string;
  signoff: string;
  /** Values saved specifically for this variant; blank means "inherit". */
  overrides: {
    subject: string;
    heading: string;
    intro: string;
    buttonLabel: string;
    closing: string;
    signoff: string;
  };
  /** Where each resolved field came from, per field. */
  inheritedFrom: Record<string, string>;
  updatedAt: string | null;
};

const TEMPLATE_NAME = "password_setup";

const clean = (v: unknown, max = 600) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : "";

const variantOf = (v: unknown): AccountEmailVariant =>
  isAccountEmailVariant(v) ? v : "default";

async function assertOwner(context: { supabase: any; userId: string }) {
  const { data: isOwner } = await context.supabase.rpc("is_platform_owner", {
    _user_id: context.userId,
  });
  if (!isOwner) throw new Error("Forbidden");
}

/** Owner-editable copy for one variant of the password setup email. */
export const getAccountEmailCopy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => ({
    variant: variantOf((input as Record<string, unknown> | null)?.["variant"]),
  }))
  .handler(async ({ data, context }): Promise<AccountEmailCopy> => {
    await assertOwner(context as any);
    const { loadAccountEmailCopyForVariant } = await import("./account-email-copy.server");
    return loadAccountEmailCopyForVariant(data.variant);
  });

/**
 * Saves owner edits for a single variant. Blank fields are stored as null so
 * the variant keeps inheriting that line from the account type or default.
 */
export const saveAccountEmailCopy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = (input ?? {}) as Record<string, unknown>;
    const variant = variantOf(i["variant"]);
    const subject = clean(i["subject"], 200);
    const heading = clean(i["heading"], 120);
    const intro = clean(i["intro"], 1200);
    const buttonLabel = clean(i["buttonLabel"], 60);
    const closing = clean(i["closing"], 600);
    const signoff = clean(i["signoff"], 160);
    if (variant === "default") {
      if (!subject) throw new Error("Subject line is required for the default wording");
      if (!heading) throw new Error("Heading is required for the default wording");
      if (!intro) throw new Error("Intro message is required for the default wording");
      if (!buttonLabel) throw new Error("Button label is required for the default wording");
    }
    return { variant, subject, heading, intro, buttonLabel, closing, signoff } as const;
  })
  .handler(async ({ data, context }): Promise<AccountEmailCopy> => {
    await assertOwner(context as any);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin.from("account_email_templates") as any).upsert(
      {
        name: TEMPLATE_NAME,
        variant: data.variant,
        subject: data.subject || null,
        heading: data.heading || null,
        intro: data.intro || null,
        button_label: data.buttonLabel || null,
        closing: data.closing || null,
        signoff: data.signoff || null,
        updated_at: new Date().toISOString(),
        updated_by: context.userId,
      },
      { onConflict: "name,variant" },
    );
    if (error) throw new Error(error.message);
    await supabaseAdmin.rpc("log_platform_action", {
      _action: "update_account_email_template",
      _target_type: "email_template",
      _target_id: `${TEMPLATE_NAME}:${data.variant}`,
      _metadata: { variant: data.variant, subject: data.subject },
    });
    const { loadAccountEmailCopyForVariant } = await import("./account-email-copy.server");
    return loadAccountEmailCopyForVariant(data.variant);
  });

/** Clears every override for a variant so it fully inherits again. */
export const clearAccountEmailCopy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const variant = variantOf((input as Record<string, unknown> | null)?.["variant"]);
    if (variant === "default") throw new Error("The default wording cannot be cleared");
    return { variant } as const;
  })
  .handler(async ({ data, context }): Promise<AccountEmailCopy> => {
    await assertOwner(context as any);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await (supabaseAdmin.from("account_email_templates") as any)
      .delete()
      .eq("name", TEMPLATE_NAME)
      .eq("variant", data.variant);
    await supabaseAdmin.rpc("log_platform_action", {
      _action: "clear_account_email_template",
      _target_type: "email_template",
      _target_id: `${TEMPLATE_NAME}:${data.variant}`,
      _metadata: { variant: data.variant },
    });
    const { loadAccountEmailCopyForVariant } = await import("./account-email-copy.server");
    return loadAccountEmailCopyForVariant(data.variant);
  });

/**
 * Renders the exact email a recipient would receive, so the owner can confirm
 * wording and layout before anything is sent.
 */
export const previewAccountEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = (input ?? {}) as Record<string, unknown>;
    return {
      variant: variantOf(i["variant"]),
      mode: i["mode"] === "temp_password" ? ("temp_password" as const) : ("set_password" as const),
      email: clean(i["email"], 160) || "recipient@organization.org",
      fullName: clean(i["fullName"], 120),
      roleLabel: clean(i["roleLabel"], 60),
      position: clean(i["position"], 120),
      draft: {
        subject: clean(i["subject"], 200),
        heading: clean(i["heading"], 120),
        intro: clean(i["intro"], 1200),
        buttonLabel: clean(i["buttonLabel"], 60),
        closing: clean(i["closing"], 600),
        signoff: clean(i["signoff"], 160),
      },
    } as const;
  })
  .handler(async ({ data, context }): Promise<{ subject: string; html: string }> => {
    await assertOwner(context as any);
    const { renderAccountEmail, loadAccountEmailCopyForVariant } = await import(
      "./account-email-copy.server"
    );
    const saved = await loadAccountEmailCopyForVariant(data.variant);
    const copy = {
      ...saved,
      ...Object.fromEntries(Object.entries(data.draft).filter(([, v]) => v)),
    } as AccountEmailCopy;
    return renderAccountEmail({
      copy,
      mode: data.mode,
      email: data.email,
      fullName: data.fullName,
      roleLabel: data.roleLabel,
      position: data.position,
      actionUrl: "https://www.apexflowsolutions.org/reset-password?preview=1",
      tempPassword: "ApexOne•••••",
    });
  });

/**
 * Sends a clearly-marked test copy of the password setup email to an address of
 * the owner's choosing. It never creates an account, never resets a password,
 * and never touches roles — the link inside is a harmless preview link.
 */
export const sendTestAccountEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = (input ?? {}) as Record<string, unknown>;
    const email = clean(i["email"], 160).toLowerCase();
    if (!/.+@.+\..+/.test(email)) throw new Error("Enter a valid test email address");
    return {
      email,
      variant: variantOf(i["variant"]),
      mode: i["mode"] === "temp_password" ? ("temp_password" as const) : ("set_password" as const),
      fullName: clean(i["fullName"], 120),
      roleLabel: clean(i["roleLabel"], 60),
      position: clean(i["position"], 120),
      draft: {
        subject: clean(i["subject"], 200),
        heading: clean(i["heading"], 120),
        intro: clean(i["intro"], 1200),
        buttonLabel: clean(i["buttonLabel"], 60),
        closing: clean(i["closing"], 600),
        signoff: clean(i["signoff"], 160),
      },
    } as const;
  })
  .handler(async ({ data, context }): Promise<{ sent: boolean; reason?: string }> => {
    await assertOwner(context as any);
    const { renderAccountEmail, loadAccountEmailCopyForVariant } = await import(
      "./account-email-copy.server"
    );
    const saved = await loadAccountEmailCopyForVariant(data.variant);
    const copy = {
      ...saved,
      ...Object.fromEntries(Object.entries(data.draft).filter(([, v]) => v)),
    } as AccountEmailCopy;

    const rendered = await renderAccountEmail({
      copy,
      mode: data.mode,
      email: data.email,
      fullName: data.fullName || undefined,
      roleLabel: data.roleLabel || undefined,
      position: data.position || undefined,
      actionUrl: "https://www.apexflowsolutions.org/reset-password?preview=1",
      tempPassword: data.mode === "temp_password" ? "ApexOne-Example-1234" : undefined,
    });

    const { sendTestAccountEmail: deliver } = await import("./account-email-send.server");
    const result = await deliver({
      email: data.email,
      subject: `[TEST] ${rendered.subject}`,
      html: rendered.html,
      text: `This is a test copy — the button below is a preview link and grants no access.\n\n${rendered.text}`,
    });

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.rpc("log_platform_action", {
      _action: "send_test_account_email",
      _target_type: "email_template",
      _target_id: `${TEMPLATE_NAME}:${data.variant}`,
      _metadata: { email: data.email, mode: data.mode, variant: data.variant, queued: result.queued },
    });

    if (!result.queued) {
      return {
        sent: false,
        reason:
          result.reason === "email_suppressed"
            ? "That address has unsubscribed or previously bounced, so nothing was sent."
            : "The test email could not be queued — try again in a moment.",
      };
    }
    return { sent: true };
  });
