# Self-hosted Auth / REST / Realtime rehearsal

This is a default-off, isolated rehearsal only. It does not replace the current owner-auth path, connect Apex Core or the frontend to a new issuer, copy application data, apply a production migration, or change DNS. The existing `docker-compose.yml` is unchanged. The overlay uses a separate named Postgres volume and loopback-only ports.

## Pinned services and dependency review

The overlay uses the official Supabase self-hosted snapshot at commit `d95ff5bda979f910698edf0741a9ccbe92fbbbfb`, the latest stable snapshot found during this review. Supabase documents that the published Docker snapshots are tested together and that updating individual service images can break compatibility. The image versions and licenses are listed in [the local notice](../deploy/self-hosted-auth/NOTICE.md).

The stack is free and self-hosted. Container image pulls require network access; once pulled, the services run locally. No paid plan, card, hosted API, or new package dependency is used. The opt-in profile was not started here, so disk/CPU usage and Windows runtime compatibility remain unverified.

## Safe configuration

1. Copy `deploy/self-hosted-auth/rehearsal.env.example` to a private file outside the repo. Fill only rehearsal values. Use URL-safe random hex for `AUTH_REHEARSAL_DB_PASSWORD` and `AUTH_REHEARSAL_JWT_SECRET`; use at least 64 random characters for `AUTH_REHEARSAL_SECRET_KEY_BASE`; and exactly 16 characters for `AUTH_REHEARSAL_REALTIME_DB_ENC_KEY`.
2. Validate the merged configuration with `docker compose --env-file <private-rehearsal-env> -f docker-compose.yml -f docker-compose.self-hosted-auth.yml config`.
3. Start only the rehearsal profile with `docker compose --env-file <private-rehearsal-env> -f docker-compose.yml -f docker-compose.self-hosted-auth.yml --profile auth-rehearsal up -d auth-rehearsal-db auth-rehearsal-auth auth-rehearsal-rest auth-rehearsal-realtime`.
4. Auth, REST, Realtime and the rehearsal DB bind only to `127.0.0.1`; none is routed through the existing Caddy or frontend. Email signup, anonymous users, and email auto-confirm are disabled. The PostgREST profile exposes only the `public` schema and the anon role. The owner-auth path remains unchanged.

The profile's ports default to DB 55432, Auth 55999, REST 53000, and Realtime 54000. They are only published on host loopback. This does not make the profile a production cutover; no frontend/Core setting points to them.

## Export / restore rehearsal data

Install the PostgreSQL client tools (`pg_dump` and `pg_restore`) on the owner machine. The script does not load `.env` or inspect repository secrets. It accepts connection URLs only for host `127.0.0.1` or `localhost`, port `AUTH_REHEARSAL_DB_PORT` (default 55432), database `postgres`, and username `postgres`. It rejects remote hosts, other ports, or other database names.

Set `AUTH_REHEARSAL_DATABASE_URL` and an external `AUTH_REHEARSAL_BACKUP_DIR`, then explicitly set `AUTH_REHEARSAL_EXPORT_CONFIRM=export-auth-rehearsal-only` before export:

`python scripts/self_hosted_auth_rehearsal.py export auth-rehearsal.dump`

Restore requires a dump from that external backup directory, `AUTH_REHEARSAL_RESTORE_DATABASE_URL` pointing at the same loopback rehearsal database, and the exact confirmation `AUTH_REHEARSAL_RESTORE_CONFIRM=restore-auth-rehearsal-only`:

`python scripts/self_hosted_auth_rehearsal.py restore auth-rehearsal.dump`

Restore uses `pg_restore --clean --if-exists`, so it can replace data only in the explicitly guarded local rehearsal database. No scripts were run against a live or production target. Do not repoint either URL at production; the script rejects non-loopback hosts and unexpected ports/database names.

## Verification / remaining gate

The CI contract test runs `docker compose config` with a temporary sanitized environment, confirms the services remain profile-gated and loopback-bound, and runs the Python safety tests with mocked `pg_dump`/`pg_restore`. A local Docker config check and image startup were not possible in this sandbox because Docker is not installed. The image pull, first-start migrations, Windows install, and owner-side restore rehearsal remain unverified; do not connect Core or production data to this profile until those checks pass.
