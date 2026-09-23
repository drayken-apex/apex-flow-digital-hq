# Lovable independence

The test: with Lovable completely unavailable and zero Lovable credits consumed,
does Apex still run? This file tracks the honest answer.

**Current answer: NO — not yet.** The independent backend now exists and runs,
but the live production site still routes through Lovable-hosted services.

## Independent today (verified)

| Piece | State | Evidence |
| --- | --- | --- |
| Apex Core API (`apex-core/`) | Runs standalone in a container, no Lovable packages | compiles clean; 6/6 contract tests pass |
| Database access | Direct Postgres over `DATABASE_URL` (`apex-core/src/db.ts`) | no vendor data API in the path |
| Yui runtime | Own identity, memory, tools, skills, world model, permission ladder | `apex-core/src/yui/runtime.ts` |
| Yui memory store | `public.yui_memory`, typed and deduplicated | migration applied |
| Inference | `InferenceProvider`; any OpenAI-compatible endpoint incl. a local core | `APEX_INFERENCE_URL` |
| Frontend build target | Plain Node server + Docker | `npm run build:node` |
| Container stack | Postgres, cache, object storage, API, worker, frontend, TLS proxy | `docker-compose.yml` |

## Still dependent on Lovable (must be removed)

| Dependency | Where | Replacement path |
| --- | --- | --- |
| Lovable Cloud database + auth (production data lives there) | `.env`, `src/integrations/supabase/*` | Restore the dump into our own Postgres/GoTrue; swap env values |
| Lovable auth broker for Google sign-in | `src/integrations/lovable/index.ts`, `src/lib/google-signin.ts` | `VITE_SELF_HOSTED=true` path already exists; needs our OAuth client |
| Lovable AI gateway (all app-tier AI) | `src/lib/apex-ai-runtime.server.ts`, `ask-apex.server.ts`, prospect `*.server.ts` | Point `APEX_INFERENCE_URL` at our inference service; move calls to `/yui/chat` |
| Lovable email services | `src/routes/lovable/email/*`, `account-email-send.server.ts` | `MailProvider` interface defined; SMTP adapter not written |
| Lovable MCP packages | `src/lib/mcp/*`, `src/routes/mcp.ts`, `vite.config.ts` | Optional surface; can be dropped or reimplemented |
| Lovable server functions as the backend | `src/lib/*.functions.ts` | Migrate group by group to Apex Core API routes |
| Lovable error reporting | `src/lib/lovable-error-reporting.ts` | Replace with our structured logging |
| `@lovable.dev/vite-tanstack-config` build plugin | `vite.config.ts` | Build-time only; does not run in production, but pins us to their toolchain |

## Provider independence

| Provider | Implementation | Ours? |
| --- | --- | --- |
| DatabaseProvider | Postgres | yes, once the data moves |
| AuthProvider | GoTrue-compatible | not yet (hosted) |
| InferenceProvider | OpenAI-compatible / hosted gateway fallback | switchable now |
| SearchProvider | Perplexity | no (external, but not Lovable) |
| Storage / Mail / Embedding / Image / Video / Speech / Queue | interfaces defined, no adapters | no |

## Independence checklist (run at cutover)

1. `docker compose up -d --build` on our host.
2. Restore the database dump into our Postgres; apply `supabase/migrations/` in order.
3. `curl :8787/health` → database reachable.
4. `curl :8787/health/providers` → no provider reporting `lovable-gateway`.
5. Sign in, load Owner Console, read CRM, open an invoice.
6. `POST /yui/chat` → grounded answer; `GET /yui/memory` → persists.
7. Block all Lovable domains at the firewall and repeat steps 3–6.
8. Only then may this file say independence is achieved.

## Phase 2 update

Removed from the dependency list (now running on our own code, verified against a real Postgres):

- Job queue and background execution — `public.apex_jobs` + independent worker process.
- Yui memory persistence — verified across a full process restart, with duplicate suppression, staleness flags and rejection of malformed memory.
- File storage — S3-compatible adapter with our own SigV4 signing, no vendor SDK.
- Outbound mail — raw SMTP adapter; relays are reported as not self-hosted.
- Service health reporting — truthful states, never OPERATIONAL for an unconfigured service.

Still required from the hosted runtime:

- Production database (data not yet restored into a self-hosted instance).
- Authentication (no independent auth service stood up; owner login not yet verified off-platform).
- Frontend data access (`*.functions.ts` still call the hosted backend).
- AI inference, unless `APEX_INFERENCE_URL` points at a local model.
- Web research (external Perplexity API).
- The three `pg_cron` schedules, which still POST to the hosted app host.
- Image generation, video generation, speech, embeddings — interfaces only.

Independence test result: **NO** — Apex cannot yet operate with Lovable unavailable.
