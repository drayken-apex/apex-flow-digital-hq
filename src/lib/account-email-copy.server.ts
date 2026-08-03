import * as React from "react";
import { render } from "@react-email/render";
import { PasswordSetupEmail, PASSWORD_SETUP_DEFAULTS } from "@/lib/email-templates/password-setup";
import type { AccountEmailCopy } from "./admin-email-template.functions";
import {
  type AccountEmailVariant,
  variantChainForRole,
  variantChainForVariant,
} from "./account-email-variants";

const TEMPLATE_NAME = "password_setup";

type RawRow = {
  variant: string;
  subject: string | null;
  heading: string | null;
  intro: string | null;
  button_label: string | null;
  closing: string | null;
  signoff: string | null;
  updated_at: string | null;
};

const FIELDS = [
  ["subject", "subject"],
  ["heading", "heading"],
  ["intro", "intro"],
  ["buttonLabel", "button_label"],
  ["closing", "closing"],
  ["signoff", "signoff"],
] as const;

async function loadRows(): Promise<Record<string, RawRow>> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await (supabaseAdmin.from("account_email_templates") as any)
    .select("variant, subject, heading, intro, button_label, closing, signoff, updated_at")
    .eq("name", TEMPLATE_NAME);
  const rows = (data ?? []) as RawRow[];
  return Object.fromEntries(rows.map((r) => [r.variant ?? "default", r]));
}

function resolve(rows: Record<string, RawRow>, chain: AccountEmailVariant[]) {
  const copy: Record<string, string> = {};
  const inheritedFrom: Record<string, string> = {};
  for (const [key, column] of FIELDS) {
    let value = "";
    let source = "";
    for (const variant of chain) {
      const raw = rows[variant]?.[column];
      if (typeof raw === "string" && raw.trim()) {
        value = raw.trim();
        source = variant;
        break;
      }
    }
    copy[key] = value || (PASSWORD_SETUP_DEFAULTS as Record<string, string>)[key] || "";
    inheritedFrom[key] = source || "built-in";
  }
  return { copy, inheritedFrom };
}

/** Wording for a given variant, resolved through role -> account type -> default. */
export async function loadAccountEmailCopyForVariant(
  variant: AccountEmailVariant,
): Promise<AccountEmailCopy> {
  const rows = await loadRows();
  const chain = variantChainForVariant(variant);
  const { copy, inheritedFrom } = resolve(rows, chain);
  const own = rows[variant];
  return {
    variant,
    subject: copy["subject"]!,
    heading: copy["heading"]!,
    intro: copy["intro"]!,
    buttonLabel: copy["buttonLabel"]!,
    closing: copy["closing"]!,
    signoff: copy["signoff"]!,
    overrides: {
      subject: own?.subject?.trim() || "",
      heading: own?.heading?.trim() || "",
      intro: own?.intro?.trim() || "",
      buttonLabel: own?.button_label?.trim() || "",
      closing: own?.closing?.trim() || "",
      signoff: own?.signoff?.trim() || "",
    },
    inheritedFrom,
    updatedAt: own?.updated_at ?? null,
  };
}

/** Backwards-compatible default-variant read. */
export async function loadAccountEmailCopy(): Promise<AccountEmailCopy> {
  return loadAccountEmailCopyForVariant("default");
}

/** The exact wording a recipient with this role receives. */
export async function loadAccountEmailCopyForRole(role: string): Promise<AccountEmailCopy> {
  const rows = await loadRows();
  const chain = variantChainForRole(role);
  const { copy, inheritedFrom } = resolve(rows, chain);
  return {
    variant: chain[0]!,
    subject: copy["subject"]!,
    heading: copy["heading"]!,
    intro: copy["intro"]!,
    buttonLabel: copy["buttonLabel"]!,
    closing: copy["closing"]!,
    signoff: copy["signoff"]!,
    overrides: { subject: "", heading: "", intro: "", buttonLabel: "", closing: "", signoff: "" },
    inheritedFrom,
    updatedAt: null,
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
