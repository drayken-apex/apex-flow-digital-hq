# Apex Core email outcome events

Apex Core exposes `POST /webhooks/email` for a selected SMTP relay or mail gateway to report terminal delivery outcomes. The endpoint is not enabled until `APEX_EMAIL_EVENTS_SECRET` is configured in the Core service. No relay is selected or configured by this source change.

## Authentication

Send `Authorization: Bearer <APEX_EMAIL_EVENTS_SECRET>`. The secret must contain at least 32 characters. Missing/short server configuration returns `503`; an absent or incorrect bearer returns `401`. Never put the secret in a URL, client bundle, or event body.

## Request

Maximum JSON body is 32 KiB. Event IDs are idempotency keys. Supported types are bounce, complaint, and unsubscribe only.

```json
{
  "event_id": "relay-event-id",
  "type": "email.bounced",
  "data": {
    "recipient": "recipient@example.com",
    "message_id": "smtp-message-id"
  }
}
```

`type` may also be named `event` or `event_type`; `event_id`, `data.recipient`, and a valid email address are required. `message_id` is optional. The endpoint rejects all other event kinds rather than guessing their effects.

## Outcomes

- `email.bounced` adds/updates the suppression record with reason `bounce` and appends a `bounced` send-history row.
- `email.complaint` uses reason `complaint` and status `complained`.
- `email.unsubscribed` uses reason `unsubscribe` and status `suppressed`.

Core writes the event idempotency row, suppression change, and history row atomically. A replay returns `200` with `duplicate: true` and does not repeat the side effects. A database error returns a generic `500` so a trusted relay may retry; raw database details are not returned.

The Core migration `apex-core/sql/008_email_events.sql` is source only; no database was changed. Apply it only through the approved database migration/cutover procedure. Relay-specific signing headers, retries, and callback configuration remain unverified until a concrete relay is selected.