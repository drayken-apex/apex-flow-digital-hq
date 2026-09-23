import { createFileRoute } from "@tanstack/react-router";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";

/**
 * Internal notification for a public form submission (lead form, career
 * application). The recipient and the template are fixed here — the browser
 * only supplies the details shown inside the notification.
 */

const ADMIN_RECIPIENT = "drayken@apexflowsolutions.org";
const FIELDS = [
  "source",
  "fullName",
  "email",
  "phone",
  "businessName",
  "message",
  "referrerPath",
  "submittedAt",
  "metadataJson",
] as const;

export const Route = createFileRoute("/api/public/notify-admin")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: Record<string, unknown>;
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return Response.json({ error: "Invalid JSON" }, { status: 400 });
        }

        const raw = (body.templateData ?? {}) as Record<string, unknown>;
        const templateData: Record<string, string> = {};
        for (const field of FIELDS) {
          const value = raw[field];
          if (typeof value === "string" && value) {
            templateData[field] = value.slice(0, 4000);
          }
        }

        if (!templateData.source) {
          return Response.json({ error: "source is required" }, { status: 400 });
        }

        const reference =
          typeof body.idempotencyKey === "string" && body.idempotencyKey
            ? body.idempotencyKey.slice(0, 200)
            : crypto.randomUUID();

        try {
          const result = await sendTemplateEmail("admin-notification", ADMIN_RECIPIENT, {
            templateData,
            idempotencyKey: `admin-notification-${reference}`,
          });
          return Response.json({ success: result.sent, reason: result.sent ? undefined : result.reason });
        } catch (error) {
          console.error("Admin notification failed", {
            message: error instanceof Error ? error.message : String(error),
          });
          return Response.json({ error: "Failed to send notification" }, { status: 500 });
        }
      },
    },
  },
});
