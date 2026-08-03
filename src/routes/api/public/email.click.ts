import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/email/click")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const params = new URL(request.url).searchParams;
        const messageId = params.get("m");
        const target = params.get("u") ?? "";

        const { isAllowedTrackedRedirect, recordEngagementEvent, trackingBaseUrl } = await import(
          "@/lib/email-tracking.server"
        );

        const safe = isAllowedTrackedRedirect(target) ? target : trackingBaseUrl();

        if (messageId && /^[a-zA-Z0-9._:-]{6,120}$/.test(messageId)) {
          await recordEngagementEvent({
            messageId,
            eventType: "click",
            targetUrl: safe,
            userAgent: request.headers.get("user-agent"),
          });
        }

        return new Response(null, {
          status: 302,
          headers: { Location: safe, "Cache-Control": "no-store" },
        });
      },
    },
  },
});
