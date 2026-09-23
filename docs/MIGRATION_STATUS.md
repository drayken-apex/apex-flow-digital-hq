# Migration status

Phase 2. The production site still runs on the Lovable-hosted backend, so the
independent stack remains a parallel environment. Nothing below is claimed as
working unless it was executed against a real Postgres database and the output
was read.

## Verified this phase (real database, real processes)

Run with `DATABASE_URL=... node --import tsx test/integration.mjs` inside `apex-core/`.

| Check | Result |
| --- | --- |
| Queue health reports real job counts | pass |
| Enqueue → claim → complete (status/attempts persisted) | pass |
| Claim is exclusive under concurrency (`FOR UPDATE SKIP LOCKED`) | pass — job claimed exactly once |
| Failure retries, then becomes terminal with the error preserved | pass |
| Unknown job kinds refused | pass |
| Memory write, then duplicate suppressed (`times_seen` grows) | pass |
| Memory retrieval with provenance and timestamps | pass |
| Expired memory flagged stale instead of served as current | pass |
| Malformed memory rejected without crashing the runtime | pass (bug found and fixed — see below) |
| Health dashboard never marks an unconfigured service OPERATIONAL | pass |
| Queue + memory survive a full process restart | pass — 5 memories, 6 jobs after restart |
| Worker loop processes real jobs | pass — probe job done in 2 ms; `mail.send` failed honestly with "MailProvider: no adapter configured" |

Bug found and repaired: `remember()` accepted empty content, an empty subject
and a missing source, which would have written unattributable rows that later
read as knowledge. It now rejects those inputs, caps content length and
validates the memory kind.

## Done

- `apex-core/` Apex Core API + Yui runtime, containerized, typechecks clean, unit + integration tests pass.
- Direct Postgres access layer (no vendor data API).
- Provider abstractions: database, auth, inference, search, storage, mail, embeddings, image, video, speech, queue.
- Storage adapter: S3-compatible with hand-written SigV4 (`providers/storage-s3.ts`), no vendor SDK. `/files` stores metadata in Postgres and hands out presigned URLs; admin credentials never leave the process.
- Mail adapter: raw SMTP with STARTTLS (`providers/mail-smtp.ts`); third-party relays are reported as not self-hosted.
- Job queue on `public.apex_jobs` plus an independent worker process (`npm run worker`).
- Truthful service health (`/health/services`): OPERATIONAL / DEGRADED / UNCONFIGURED / FAILED / MIGRATION.
- Portable schema: `sql/001_apex_core.sql` (jobs, files, audit events) and `sql/002_yui_memory_portable.sql` (memory with no vendor auth dependency).
- Backup/export procedure: `scripts/export-hosted-backup.sh` (schema, data, custom-format dump, plus inventories of tables, functions, policies, triggers, enums, auth users, storage objects, extensions, cron jobs and row counts) with an optional rehearsal restore.
- Migration verification: `apex-core/scripts/verify-migration.ts` compares hosted vs target on table counts, critical record counts, functions, enums, triggers, indexes and foreign-key integrity; exits non-zero on any difference.
- Privilege repair migration: anonymous execute revoked on `can_i_build`, `has_builder_access` and `sync_prospect_outcome`, with a guard that fails the migration if a privileged function is left open to anonymous callers.
- Repaired the Prospect Autopilot "Everything gathered" tab, which was built but never wired to a switch.

## Not started / still on the hosted backend

- Production data has **not** been restored into a self-hosted database yet. The export and verification scripts exist and are ready to run against a real host; they need a target machine with Docker.
- Authentication is still the hosted provider behind `AuthProvider`. No owner login has been performed against an independent auth service, so no such claim is made.
- Frontend `*.functions.ts` modules still talk to the hosted backend directly. The Core API is the intended replacement path; route-by-route migration has not begun.
- Inference still routes to the external gateway unless `APEX_INFERENCE_URL` is set. The interface is ready; no local model is running.
- Image generation, video generation, speech and embeddings: interfaces only, reported UNCONFIGURED.
- Staging and development environments are defined by compose configuration only; no second environment is running.
- `/physical-infrastructure` page and Builder Yui sandbox tools: not started.

## Can Apex operate with Lovable unavailable?

**No.** The independent API, queue, worker, memory, storage and mail layers run
without it, but production data, authentication and the frontend's data access
are still hosted. That remains the blocking work.
