# Migration status

Phase 1 complete: the independent runtime boundary exists. The production site
still runs on Lovable-hosted services, so this is a parallel backend, not a
cutover.

## Done

- `apex-core/` — Apex Core API + Yui runtime, containerized, compiles clean, tests pass.
- Direct Postgres access layer (no vendor data API).
- Provider abstractions for database, auth, inference, search, storage, mail, embeddings, image, video, speech, queue.
- Yui runtime: identity, permission ladder (READ → OWNER_ONLY), evidence grading, typed memory with deduplication and staleness, tool registry, skill contracts, world snapshot, tool-calling loop.
- `public.yui_memory` table with access rules.
- `docker-compose.yml` + Caddy TLS proxy: Postgres (pgvector), Redis, MinIO, API, worker, frontend, proxy.
- Honest capability registry; unfinished endpoints return 501.

## Not started

- Moving app-tier `*.functions.ts` calls onto the Core API.
- Storage, mail, embedding, image, video and speech adapters.
- Worker process loop (the container is defined; the loop is not written).
- Yui builder sandbox (branching, test runs, evaluations, deploy/rollback).
- Prospect verification rebuild around source evidence (`/crm/demand` exposes the rows; the verification workflow is not rebuilt).
- Physical-infrastructure page and its data model.
- Data migration off the hosted database, and self-hosted auth.

## Known broken or unverified in the existing app

- 22 pre-existing database linter warnings about security-definer functions callable by signed-in users (not introduced here).
- Prospect intent classification still infers demand rather than requiring verified listings.
- Autopilot outreach claims are not proven by a delivery receipt.
