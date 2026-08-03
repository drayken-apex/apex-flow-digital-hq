import * as React from "react";
import { render } from "@react-email/render";
import { PasswordSetupEmail, PASSWORD_SETUP_DEFAULTS } from "@/lib/email-templates/password-setup";
import type { AccountEmailCopy } from "./admin-email-template.functions";

const TEMPLATE_NAME = "password_setup";

/** Reads the saved copy for the password setup email, applying defaults. */
export async function loadAccountEmailCopy(): Promise<AccountEmailCopy> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await (supabaseAdmin.from("account_email_templates") as any)
    .select("subject, heading, intro, button_label, closing, signoff, updated_at")
    .eq("name", TEMPLATE_NAME)
    .maybeSingle();
  const row = (data ?? null) as any;
  return {
    subject: row?.subject || PASSWORD_SETUP_DEFAULTS.subject,
    heading: row?.heading || PASSWORD_SETUP_DEFAULTS.heading,
    intro: row?.intro || PASSWORD_SETUP_DEFAULTS.intro,
    buttonLabel: row?.button_label || PASSWORD_SETUP_DEFAULTS.buttonLabel,
    closing: row?.closing || PASSWORD_SETUP_DEFAULTS.closing,
    signoff: row?.signoff || PASSWORD_SETUP_DEFAULTS.signoff,
    updatedAt: row?.updated_at ?? null,
  };
}

export async function renderAccountEmail(args: {
  copy: AccountEmailCopy;
  mode: "set_password" | "temp_password";
  email: string;
  fullName?: string;
  roleLabel?: string;
  position?: string;
  actionUrl?: string;
  tempPassword?: string;
}): Promise<{ subject: string; html: string; text: string }> {
  const element = React.createElement(PasswordSetupEmail, {
    heading: args.copy.heading,
    intro: args.copy.intro,
    buttonLabel: args.copy.buttonLabel,
    closing: args.copy.closing,
    signoff: args.copy.signoff,
    email: args.email,
    fullName: args.fullName,
    roleLabel: args.roleLabel,
    position: args.position,
    actionUrl: args.actionUrl,
    tempPassword: args.tempPassword,
    mode: args.mode,
  });
  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);
  return { subject: args.copy.subject, html, text };
}
