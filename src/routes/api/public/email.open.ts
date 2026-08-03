import { createFileRoute } from "@tanstack/react-router";

/** 1x1 transparent GIF served for every tracked email open. */
const PIXEL = Uint8Array.from([
  0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x80, 0x00, 0x00, 0xff, 0xff, 0xff,
  0x00, 0x00, 0x00, 0x21, 0xf9, 0x04, 0x01, 0x00, 0x00, 0x00, 0x00, 0x2c, 0x00, 0x00, 0x00, 0x00,
  0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x02, 0x44, 0x01, 0x00, 0x3b,
]);

export const Route = createFileRoute("/api/public/email/open")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const messageId = new URL(request.url).searchParams.get("m");
        if (messageId && /^[a-zA-Z0-9._:-]{6,120}$/.test(messageId)) {
          const { recordEngagementEvent } = await import("@/lib/email-tracking.server");
          await recordEngagementEvent({
            messageId,
            eventType: "open",
            userAgent: request.headers.get("user-agent"),
          });
        }
        return new Response(PIXEL, {
          headers: {
            "Content-Type": "image/gif",
            "Cache-Control": "no-store, no-cache, must-revalidate, private",
            "Content-Length": String(PIXEL.byteLength),
          },
        });
      },
    },
  },
});
