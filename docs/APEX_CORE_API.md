# Apex Core API

A standalone service in `apex-core/`. Hono + direct Postgres, no Lovable
packages. Run it with `npm start` inside `apex-core/`, or as the
`apex-core-api` container.

Every route group reports its real state. Unfinished endpoints answer **501**
with their status — they never fabricate a success, and nothing they return may
be treated as data. `GET /capabilities-status` lists the whole registry.

## Auth

Bearer token on every non-public route, verified through `AuthProvider`
(GoTrue-compatible today). Unverified callers get 401.

## Routes

| Route | Method | Status |
| --- | --- | --- |
| `/health` | GET | implemented — process + database |
| `/health/providers` | GET | implemented — per-provider health and whether it is ours |
| `/capabilities-status` | GET | implemented |
| `/auth/whoami` | GET | migration adapter |
| `/users`, `/organizations`, `/permissions` | GET | implemented |
| `/crm/leads`, `/crm/prospects`, `/crm/demand`, `/crm/projects`, `/crm/initiatives` | GET | implemented |
| `/crm/tasks` | GET | 501 — model still app-tier |
| `/invoices`, `/pricing`, `/capabilities` | GET | implemented |
| `/quotes` | GET | 501 — physical quoting not built |
| `/notifications`, `/events` | GET | implemented |
| `/files` | GET | 501 — no storage adapter |
| `/research` | POST | migration adapter; returns sources or grades itself UNKNOWN |
| `/media/images`, `/media/video`, `/media/audio` | POST | 501 — interfaces only |
| `/yui/chat` | POST | runs the tool loop, returns reply + graded tool trail |
| `/yui/memory` | GET | implemented for existing recall; business-scope boundary remains under review |
| `/yui/memory` | POST | disabled, returns `stored: false`; durable writes require business-scoped drafts and trusted-IP owner approval, which are not implemented yet |
| `/yui/tools` | GET | registry with permissions and failure modes |
| `/yui/tools/:name` | POST | executes one tool, always graded; `remember` fails closed until staged approval exists |
| `/yui/owner/trusted-networks/preview` | GET | owner-only detected-address preview |
| `/yui/owner/trusted-networks` | GET | owner-only allowlist and pending requests |
| `/yui/owner/trusted-networks/bootstrap` | POST | one-time direct-loopback first entry; normal owner session required |
| `/yui/owner/trusted-networks/requests` | POST | stage a candidate network for separate approval |
| `/yui/owner/trusted-networks/requests/:id/approve` | POST | owner session + already trusted IP required |
| `/yui/owner/trusted-networks/:entryId` | DELETE | owner session + already trusted IP required |

Builder `change_approve`, `change_reject`, and `change_discard` also require both the verified owner session and an active allowlisted source IP. Other owner-only routes remain identity-gated reads/administrative requests, not action approvals.

## IP resolution and deployment

Core uses the socket peer by default. It accepts `CF-Connecting-IP` only when that peer falls within Cloudflare's published IP ranges or the explicitly configured `APEX_TRUSTED_TUNNEL_PROXY_CIDRS`. Never use `X-Forwarded-For` as authority. For local Docker `cloudflared`, configure only the exact socket-peer CIDR after verifying the network path; leave the variable blank otherwise. The owner allowlist starts empty and denies approvals until the one-time direct-loopback bootstrap has succeeded. If Core sees a container bridge rather than loopback, stop and resolve the deployment boundary instead of trusting the bridge.

Approval attempts are recorded in `apex_audit_events` with resolved identity, source IP, allow/deny result, reason, and action ID. If the database audit write fails, Core refuses the approval.

## Current scope gaps

There is no “Let Apex act” Core route, Desktop Node approval/action-grant API, or Core MCP endpoint in the approved base. The Desktop Node v0 package is read-only. Do not enable those tools until their follow-up Core integration calls the shared gate. The existing durable-memory table is user-scoped, not business-scoped; all direct durable memory writes have been disabled pending a separate draft/approval flow that enforces business context in the database.

## Environment

`DATABASE_URL`, `APEX_AUTH_URL`, `APEX_AUTH_PUBLISHABLE_KEY`,
`APEX_INFERENCE_URL`, `APEX_INFERENCE_API_KEY`, `APEX_INFERENCE_MODEL`,
`PERPLEXITY_API_KEY`, `APEX_OWNER_EMAIL`, `APEX_ENV`, `APEX_CORE_PORT`,
`APEX_TRUSTED_TUNNEL_PROXY_CIDRS`.
`LOVABLE_API_KEY` is only a temporary inference fallback.

## Tests

`cd apex-core && npm test && npm run typecheck` — guards permission contracts, owner+IP decisions, empty/expired allowlists, Cloudflare/Tunnel IP resolution, direct-loopback bootstrap constraints, and fail-closed memory writes. Full `Verify Apex` also runs these Core tests.
