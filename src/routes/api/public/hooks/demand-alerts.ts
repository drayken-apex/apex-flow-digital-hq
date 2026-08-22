import { createFileRoute } from "@tanstack/react-router";

/**
 * Scheduled priority-alert dispatch.
 *
 * Called by pg_cron every few minutes. Sends the queued team alerts for open,
 * high-priority demand requests. Caller must present the project public key.
 */

function unauthorized() {
  return new Response(JSON.stringify({ error: "Unauthorized" }), {
    status: 401,
    headers: { "Content-Type": "application/json" },
  });
}

export const Route = createFileRoute("/api/public/hooks/demand-alerts")({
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

        const { runDemandAlertQueue } = await import("@/lib/demand-alert-queue.server");
        const result = await runDemandAlertQueue({ origin: new URL(request.url).origin });

        return new Response(JSON.stringify({ success: true, ...result }), {
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  },
});
