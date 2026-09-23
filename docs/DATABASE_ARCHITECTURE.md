# Database architecture

## Hosted inventory (measured, not assumed)

Taken directly from the live database during Phase 2:

- 95 tables in `public`
- 102 functions
- 213 row-level access policies
- 109 triggers
- 44 enum types
- 8 extensions
- 7 authentication users
- 1 storage bucket

Three scheduled jobs run in the database (`pg_cron`) and call the hosted app
over HTTPS: daily lead follow-up (15:00 UTC), hourly prospect autopilot, hourly
signal follow-ups. These are a hosted-runtime dependency: on cutover they must
point at the independent API host instead.

## Self-hosted target

`docker-compose.yml` runs `pgvector/pgvector:pg16` with a persistent volume,
credentials from the environment, a `pg_isready` health check, and **no
published port** — only the Core API, worker and migration tooling reach it.
The frontend never connects to Postgres directly; it goes through the Apex Core
API.

Schema sources, in order:

1. The hosted dump (`scripts/export-hosted-backup.sh`) — the authoritative copy of the 95 application tables, enums, functions, triggers and policies.
2. `apex-core/sql/001_apex_core.sql` — independent-stack tables: `apex_jobs` (queue), `apex_files` (object metadata), `apex_audit_events` (audit trail).
3. `apex-core/sql/002_yui_memory_portable.sql` — Yui memory for a fresh environment that was not restored from a dump. No vendor auth dependency.

`vector` is present in the container image and required for future embedding
work. It is not available in the development sandbox, so local verification
skips it; nothing in the current code path depends on it yet.

## Backup and restore

`scripts/export-hosted-backup.sh` writes, into a timestamped directory: a
schema-only dump, a data-only dump, a custom-format dump for selective restore,
and inventories (tables, functions, policies, triggers, enums, auth users,
storage objects, extensions, cron jobs, per-table row counts). Set
`REHEARSAL_DATABASE_URL` to restore into a throwaway database in the same run —
a backup that has never been restored is not a verified backup.

## Migration verification

`apex-core/scripts/verify-migration.ts` (`npm run verify-migration`) compares
`HOSTED_DATABASE_URL` against `TARGET_DATABASE_URL`: table count, per-table row
counts for the critical set (profiles, organizations, user_roles,
role_permissions, leads, prospects, prospect_companies,
prospect_demand_signals, organization_projects, owner_initiatives,
capabilities, capability_pricing, invoices, notifications, ai_conversations,
yui_memory), functions, enums, triggers, indexes and foreign-key integrity.
It writes `reports/migration-verification.json` and exits non-zero on any
difference. A completed import command is not evidence of a successful
migration; this report is.

## Access model

Application traffic reaches data through the Core API, which authorizes the
caller before touching Postgres. Database-level policies from the hosted system
are preserved in the restore, so a future direct-connection client stays
constrained. Yui never runs free-form SQL: her tools are typed, permission-
ranked and audited into `apex_audit_events`.
