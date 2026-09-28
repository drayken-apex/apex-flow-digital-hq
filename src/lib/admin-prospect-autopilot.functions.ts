import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { validateAutopilotSettings } from "@/lib/prospect-autopilot-settings.server";

async function assertOwner(context: { supabase: any; userId: string }) {
  const { data } = await context.supabase.rpc("is_platform_owner", { _user_id: context.userId });
  if (!data) throw new Error("Forbidden");
}

/** Owner-only: current autopilot configuration plus the recent run history. */
export const getAutopilotState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertOwner(context as any);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;

    const { data: settings } = await admin
      .from("prospect_autopilot_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();
    const { data: runs } = await admin
      .from("prospect_autopilot_runs")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(15);
    const { data: lease } = await admin
      .from("job_leases")
      .select("paused, pause_reason, locked_until")
      .eq("job_name", "prospect_autopilot")
      .maybeSingle();
    const { count: queued } = await admin
      .from("prospect_signal_emails")
      .select("id", { count: "exact", head: true })
      .eq("trigger_status", "autopilot")
      .eq("status", "pending");
    const { count: sent } = await admin
      .from("prospect_signal_emails")
      .select("id", { count: "exact", head: true })
      .eq("trigger_status", "autopilot")
      .eq("status", "sent");

    const { inferenceConfig } = await import("./inference.server");
    let inferenceConfigured = false;
    try { inferenceConfig(); inferenceConfigured = true; } catch { /* configuration is incomplete */ }
    return {
      connections: { source: Boolean(process.env.APEX_PROSPECT_SOURCE_URL), inference: inferenceConfigured, mail: Boolean(process.env.APEX_SMTP_HOST && process.env.APEX_MAIL_FROM), schedulerCredential: (process.env.APEX_SCHEDULER_SECRET?.length ?? 0) >= 32 },
      settings: settings ?? null,
      runs: runs ?? [],
      lease: lease ?? null,
      queuedOutreach: queued ?? 0,
      sentOutreach: sent ?? 0,
    };
  });

/** Owner-only: saves the autopilot configuration. */
export const saveAutopilotSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(validateAutopilotSettings)
  .handler(async ({ data, context }) => {
    await assertOwner(context as any);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin.from("prospect_autopilot_settings") as any)
      .update({ ...data, updated_at: new Date().toISOString(), updated_by: context.userId })
      .eq("id", "default");
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Owner-only: runs one full autopilot cycle right now. */
export const runAutopilotNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertOwner(context as any);
    const { runProspectAutopilot } = await import("@/lib/prospect-autopilot.server");
    return runProspectAutopilot({ triggerSource: "manual" });
  });

/** Owner-only: clears a paused autopilot so the hourly schedule resumes. */
export const resumeAutopilot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertOwner(context as any);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin.from("job_leases") as any)
      .update({ paused: false, pause_reason: null, locked_until: new Date().toISOString() })
      .eq("job_name", "prospect_autopilot");
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/**
 * Owner-only: everything autopilot has gathered — the companies it researched,
 * the requests it detected on them, and every email it queued or sent.
 */
export const getAutopilotHarvest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertOwner(context as any);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;

    const { data: emails } = await admin
      .from("prospect_signal_emails")
      .select(
        "id, prospect_id, signal_id, to_email, subject, body, status, send_after, sent_at, error, created_at, prospect_companies(name, website, phone, location)",
      )
      .eq("trigger_status", "autopilot")
      .order("created_at", { ascending: false })
      .limit(200);

    const { data: companies } = await admin
      .from("prospect_companies")
      .select(
        "id, name, website, phone, contact_email, contact_name, owner_name, owner_title, owner_phone, owner_email, managers, location, address, niche, industry, company_size, distance_miles, fit_score, fit_reason, call_status, outcome, last_contacted_at, created_at, source, status",
      )
      .order("created_at", { ascending: false })
      .limit(200);

    const { data: signals } = await admin
      .from("prospect_demand_signals")
      .select("id, prospect_id, service, summary, evidence, confidence, status, source, source_url, detected_at")
      .order("detected_at", { ascending: false })
      .limit(300);

    return {
      emails: emails ?? [],
      companies: companies ?? [],
      signals: signals ?? [],
    };
  });
