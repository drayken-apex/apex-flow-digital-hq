import { createFileRoute } from "@tanstack/react-router";

/**
 * Scheduled lead follow-up.
 *
 * Called by pg_cron once a day. Finds leads that are still untouched two days
 * after they came in and sends a single personal follow-up email, then stamps
 * followed_up_at so it can never send twice.
 */

const FOLLOW_UP_AFTER_HOURS = 48;
const BATCH_LIMIT = 25;

function unauthorized() {
  return new Response(JSON.stringify({ error: "Unauthorized" }), {
    status: 401,
    headers: { "Content-Type": "application/json" },
  });
}

export const Route = createFileRoute("/api/public/hooks/lead-followup")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const accepted = [
          process.env["SUPABASE_PUBLISHABLE_KEY"],
          process.env["VITE_SUPABASE_ANON_KEY"],
          process.env["VITE_SUPABASE_PUBLISHABLE_KEY"],
        ].filter((v): v is string => !!v);
        const provided =
          request.headers.get("apikey") ??
          request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
          "";
        if (accepted.length === 0 || !accepted.includes(provided)) return unauthorized();

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const cutoff = new Date(Date.now() - FOLLOW_UP_AFTER_HOURS * 3600_000).toISOString();

        const { data: leads, error } = await supabaseAdmin
          .from("leads")
          .select("id, full_name, email, source, status, created_at")
          .is("followed_up_at", null)
          .eq("status", "new")
          .eq("is_demo", false)
          .lt("created_at", cutoff)
          .order("created_at", { ascending: true })
          .limit(BATCH_LIMIT);

        if (error) {
          console.error("lead-followup: query failed", error.message);
          return new Response(JSON.stringify({ success: false, error: error.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }

        const origin = new URL(request.url).origin;
        let sent = 0;
        const failures: string[] = [];

        for (const lead of leads ?? []) {
          if (!lead.email) continue;
          const firstName = (lead.full_name ?? "").trim().split(/\s+/)[0] || "there";
          try {
            const res = await fetch(`${origin}/lovable/email/transactional/send`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-internal-service-key": process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "",
              },
              body: JSON.stringify({
                templateName: "lead-followup",
                recipientEmail: lead.email,
                idempotencyKey: `lead-followup-${lead.id}`,
                templateData: {
                  firstName,
                  source: lead.source,
                  bookingUrl: "https://www.apexflowsolutions.org/consultation",
                },
              }),
            });
            if (!res.ok) {
              const text = await res.text();
              failures.push(`${lead.id}: ${res.status} ${text}`);
              continue;
            }
            await supabaseAdmin
              .from("leads")
              .update({ followed_up_at: new Date().toISOString() })
              .eq("id", lead.id);
            sent += 1;
          } catch (err) {
            failures.push(`${lead.id}: ${String(err)}`);
          }
        }

        if (failures.length) console.error("lead-followup failures", failures);

        return new Response(
          JSON.stringify({ success: true, candidates: leads?.length ?? 0, sent, failed: failures.length }),
          { headers: { "Content-Type": "application/json" } },
        );
      },
    },
  },
});
