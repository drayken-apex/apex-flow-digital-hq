import { authorizeScheduler } from "@/lib/scheduler-auth.server";
import { createFileRoute } from "@tanstack/react-router";

/**
 * Scheduled prospect autopilot.
 *
 * Called by pg_cron every hour. Each run is bounded, a database lease keeps two
 * runs from overlapping, and queued outreach is de-duplicated per company so a
 * re-run can never email anyone twice.
 */
export const Route = createFileRoute("/api/public/hooks/prospect-autopilot")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!authorizeScheduler(request)) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          });
        }

        const { runProspectAutopilot } = await import("@/lib/prospect-autopilot.server");
        try {
          const result = await runProspectAutopilot();
          if (result.reason) console.warn("prospect-autopilot:", result.reason);
          return new Response(JSON.stringify({ success: true, ...result }), {
            headers: { "Content-Type": "application/json" },
          });
        } catch (err) {
          console.error("prospect-autopilot failed", err);
          return new Response(JSON.stringify({ success: false, error: String(err) }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
      },
    },
  },
});
