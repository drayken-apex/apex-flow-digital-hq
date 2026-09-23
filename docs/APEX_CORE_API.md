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
| `/yui/memory` | GET/POST | implemented |
| `/yui/tools` | GET | registry with permissions and failure modes |
| `/yui/tools/:name` | POST | executes one tool, always graded |
| `/yui/skills` | GET | skill contracts |
| `/yui/world` | GET | world snapshot from real rows |
| `/yui/system` | GET | runtime + provider + database self-report |
| `/yui/tasks`, `/yui/builder` | GET/POST | 501 — needs the worker and sandbox runner |

## Environment

`DATABASE_URL`, `APEX_AUTH_URL`, `APEX_AUTH_PUBLISHABLE_KEY`,
`APEX_INFERENCE_URL`, `APEX_INFERENCE_API_KEY`, `APEX_INFERENCE_MODEL`,
`PERPLEXITY_API_KEY`, `APEX_OWNER_EMAIL`, `APEX_ENV`, `APEX_CORE_PORT`.
`LOVABLE_API_KEY` is only a temporary inference fallback.

## Tests

`cd apex-core && npm test` — guards the honesty contracts: every tool declares
permissions and failure modes, unknown tools fail loudly, unconfigured providers
throw instead of pretending, and no unbuilt group is marked implemented.
