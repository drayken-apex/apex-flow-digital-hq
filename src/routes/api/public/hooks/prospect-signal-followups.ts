import { createFileRoute } from "@tanstack/react-router";

/**
 * Scheduled sender for demand-signal follow-up emails.
 *
 * Called by pg_cron. The work per run is bounded, a database lease keeps two
 * runs from overlapping, and each queued row is stamped as it is sent so a
 * re-run never delivers twice.
 */
export const Route = createFileRoute("/api/public/hooks/prospect-signal-followups")({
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
        if (accepted.length === 0 || !accepted.includes(provided)) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          });
        }

        const { runSignalEmailQueue } = await import("@/lib/prospect-workflow-queue.server");
        try {
          const result = await runSignalEmailQueue();
          if (result.reason) console.warn("prospect-signal-followups:", result.reason);
          return new Response(JSON.stringify({ success: true, ...result }), {
            headers: { "Content-Type": "application/json" },
          });
        } catch (err) {
          console.error("prospect-signal-followups failed", err);
          return new Response(JSON.stringify({ success: false, error: String(err) }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
      },
    },
  },
});
