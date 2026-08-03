import { supabase } from "@/integrations/supabase/client";
import { trackFunnel } from "@/lib/funnel";
import type { Database } from "@/integrations/supabase/types";

export type LeadSource = Database["public"]["Enums"]["lead_source"];

export type LeadInput = {
  source: LeadSource;
  full_name: string;
  email: string;
  phone?: string | null;
  business_name?: string | null;
  message?: string | null;
  sms_consent?: boolean;
  marketing_consent?: boolean;
  metadata?: Record<string, unknown>;
};

export async function submitLead(input: LeadInput) {
  const referrer_path =
    typeof window !== "undefined" ? window.location.pathname : null;
  const user_agent =
    typeof navigator !== "undefined" ? navigator.userAgent : null;

  const { error } = await supabase.from("leads").insert({
    source: input.source,
    full_name: input.full_name.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone?.trim() || null,
    business_name: input.business_name?.trim() || null,
    message: input.message?.trim() || null,
    sms_consent: !!input.sms_consent,
    marketing_consent: !!input.marketing_consent,
    metadata: (input.metadata ?? {}) as never,
    referrer_path,
    user_agent,
  });

  if (error) {
    console.error("Lead submission failed", error);
    trackFunnel("form_error", `lead:${input.source}`, { reason: error.code ?? "insert_failed" });
    throw new Error("We couldn't submit your request right now. Please try again in a moment.");
  }

  trackFunnel("form_submit", `lead:${input.source}`);


  // Fire-and-forget admin notification email. Never block the user flow on this.
  try {
    void fetch("/lovable/email/transactional/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        templateName: "admin-notification",
        recipientEmail: "drayken@apexflowsolutions.org",
        idempotencyKey: `lead-${input.source}-${input.email}-${Date.now()}`,
        templateData: {
          source: input.source,
          fullName: input.full_name,
          email: input.email,
          phone: input.phone ?? "",
          businessName: input.business_name ?? "",
          message: input.message ?? "",
          referrerPath: referrer_path ?? "",
          submittedAt: new Date().toISOString(),
          metadataJson: JSON.stringify(input.metadata ?? {}, null, 2),
        },
      }),
    }).catch((err) => {
      console.warn("Admin notification failed", err);
    });
  } catch (err) {
    console.warn("Admin notification failed to dispatch", err);
  }
}
