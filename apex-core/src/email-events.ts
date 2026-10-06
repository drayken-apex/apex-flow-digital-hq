import { timingSafeEqual } from "node:crypto";
import { Hono } from "hono";
import { query } from "./db.js";
import { env } from "./env.js";

export const EMAIL_EVENT_OUTCOMES = {
  "email.bounced": {
    reason: "bounce",
    status: "bounced",
    message: "Permanent bounce — email address is invalid or rejected",
  },
  "email.complaint": {
    reason: "complaint",
    status: "complained",
    message: "Spam complaint — recipient marked email as spam",
  },
  "email.unsubscribed": {
    reason: "unsubscribe",
    status: "suppressed",
    message: "Recipient unsubscribed",
  },
} as const;

export type EmailEventType = keyof typeof EMAIL_EVENT_OUTCOMES;
export type EmailEvent = {
  event_id: string;
  type: EmailEventType;
  data: { recipient: string; message_id: string | null };
};
export type EmailEventRecorder = (event: EmailEvent) => Promise<boolean>;
type EmailEventQuery = (sql: string, params: unknown[]) => Promise<Array<{ processed: boolean }>>;

const defaultEmailEventQuery: EmailEventQuery = (sql, params) =>
  query<{ processed: boolean }>(sql, params);

type RouterOptions = { secret?: string; record?: EmailEventRecorder };

function secureEquals(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function parseEmailEvent(value: unknown): EmailEvent | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  const eventId = typeof input["event_id"] === "string" ? input["event_id"].trim() : "";
  const typeValue = input["type"] ?? input["event"] ?? input["event_type"];
  const supportedType = typeof typeValue === "string" && Object.prototype.hasOwnProperty.call(EMAIL_EVENT_OUTCOMES, typeValue);
  if (!eventId || eventId.length > 200 || !supportedType) return null;
  const data = input["data"];
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const fields = data as Record<string, unknown>;
  const recipient = typeof fields["recipient"] === "string" ? fields["recipient"].trim().toLowerCase() : "";
  if (recipient.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) return null;
  const messageId = typeof fields["message_id"] === "string" ? fields["message_id"].trim() : "";
  if (messageId.length > 255) return null;
  return {
    event_id: eventId,
    type: typeValue as EmailEventType,
    data: { recipient, message_id: messageId || null },
  };
}

/** One SQL statement makes dedupe, suppression, and history updates atomic. */
export async function recordEmailEvent(
  event: EmailEvent,
  runQuery: EmailEventQuery = defaultEmailEventQuery,
): Promise<boolean> {
  const outcome = EMAIL_EVENT_OUTCOMES[event.type];
  const rows = await runQuery(
    `with new_event as (
       insert into public.apex_email_events (event_id, event_type, recipient_email, message_id)
       values ($1, $2, $3, $4)
       on conflict (event_id) do nothing
       returning event_id
     ), suppression as (
       insert into public.suppressed_emails (email, reason, metadata)
       select $3, $5, jsonb_build_object('event_id', $1, 'source', 'apex-core')
       from new_event
       on conflict (email) do update
         set reason = excluded.reason, metadata = excluded.metadata
       returning email
     ), history as (
       insert into public.email_send_log
         (message_id, template_name, recipient_email, status, error_message, metadata)
       select $4, 'system', $3, $6, $7, jsonb_build_object('event_id', $1, 'source', 'apex-core')
       from new_event
       returning id
     )
     select exists (select 1 from new_event) as processed`,
    [event.event_id, event.type, event.data.recipient, event.data.message_id, outcome.reason, outcome.status, outcome.message],
  );
  return rows[0]?.processed === true;
}

/** Public relay callback contract: bearer-authenticated JSON, no provider SDK or credentials. */
export function createEmailEventsRouter(options: RouterOptions = {}): Hono {
  const router = new Hono();
  const secret = options.secret ?? env.emailEventsSecret;
  const record = options.record ?? recordEmailEvent;

  router.post("/", async (c) => {
    if (!secret || secret.length < 32) {
      return c.json({ error: "email_event_ingest_unconfigured" }, 503);
    }
    const authorization = c.req.header("authorization") ?? "";
    const match = /^Bearer\s+(.+)$/i.exec(authorization);
    if (!match || !secureEquals(match[1] ?? "", secret)) {
      return c.json({ error: "unauthorized" }, 401);
    }

    const raw = await c.req.text().catch(() => "");
    if (Buffer.byteLength(raw, "utf8") > 32_768) return c.json({ error: "payload_too_large" }, 413);
    let payload: unknown;
    try {
      payload = JSON.parse(raw);
    } catch {
      return c.json({ error: "invalid_json" }, 400);
    }
    const event = parseEmailEvent(payload);
    if (!event) return c.json({ error: "invalid_email_event" }, 400);

    try {
      const processed = await record(event);
      return c.json({ accepted: true, duplicate: !processed });
    } catch (error) {
      console.error(JSON.stringify({
        at: new Date().toISOString(),
        level: "error",
        message: "email_event_processing_failed",
        event_id: event.event_id,
        error: error instanceof Error ? error.name : "unknown",
      }));
      return c.json({ error: "email_event_processing_failed" }, 500);
    }
  });

  return router;
}

export const emailEventsRouter = createEmailEventsRouter();