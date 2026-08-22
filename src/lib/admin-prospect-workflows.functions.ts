import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Owner-only: drains the queued demand-signal follow-ups right now. */
export const runSignalFollowupsNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isOwner } = await context.supabase.rpc("is_platform_owner", {
      _user_id: context.userId,
    });
    if (!isOwner) throw new Error("Forbidden");

    const { runSignalEmailQueue } = await import("@/lib/prospect-workflow-queue.server");
    return runSignalEmailQueue({ ignoreLease: true });
  });

/** Owner-only: clears a paused sending job so the schedule picks it back up. */
export const resumeSignalFollowups = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isOwner } = await context.supabase.rpc("is_platform_owner", {
      _user_id: context.userId,
    });
    if (!isOwner) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin.from("job_leases") as any)
      .update({ paused: false, pause_reason: null, locked_until: new Date().toISOString() })
      .eq("job_name", "prospect_signal_followups");
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Owner-only: sends the queued priority demand alerts to the team right now. */
export const runDemandAlertsNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isOwner } = await context.supabase.rpc("is_platform_owner", {
      _user_id: context.userId,
    });
    if (!isOwner) throw new Error("Forbidden");

    const { runDemandAlertQueue } = await import("@/lib/demand-alert-queue.server");
    return runDemandAlertQueue({ ignoreLease: true });
  });

/** Owner-only: clears a paused alert job so the schedule picks it back up. */
export const resumeDemandAlerts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isOwner } = await context.supabase.rpc("is_platform_owner", {
      _user_id: context.userId,
    });
    if (!isOwner) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin.from("job_leases") as any)
      .update({ paused: false, pause_reason: null, locked_until: new Date().toISOString() })
      .eq("job_name", "demand_priority_alerts");
    if (error) throw new Error(error.message);
    return { ok: true };
  });
