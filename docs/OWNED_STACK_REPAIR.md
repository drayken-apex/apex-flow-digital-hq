# Yui and Autopilot first

## Scope retained

The owner requested all Apex work discussed previously, with Yui and Autopilot first. The accessible conversation establishes always-on operation with Windows off, owned infrastructure, GitHub as source of truth, persistent Yui memory and authorized tools, prospect collection that survives AI outages, follow-ups, email/notifications and dependable scheduling.

Keep physical/field service, residential pages, customer/job/material records, quotes/signatures, six-hour quote deadlines, appointments and billing on the backlog. Detailed feature specifications beyond the accessible conversation are still needed. Do not invent business policies or mark these features implemented.

## Changes in this branch

- Web AI calls, including summaries, discovery, demand analysis and personalization, share explicit inference configuration. Lovable requires opt-in. Signed-in chat prefers the production provider; database-configured runtimes remain available when production configuration is absent.
- Core memory reads, writes, deduplication and tools carry the caller's identity. General chat loads durable memory and reports inference failures. Developer tools use their authorized surface. Administrative reads require owner access until tenant-scoped replacements exist.
- Interrupted Core jobs have expiring leases, heartbeat renewal and stale-worker fencing. Ambiguous mail work stops for review instead of automatically sending again.
- Manual Autopilot runs honor the same lock as scheduled runs. A zero stage limit disables that stage. AI-only demand guesses cannot trigger automated outreach.
- Source-backed discovery can accept cited company records without inference. This is a connector contract, not a deployed source. Without a configured source, model-based discovery still requires inference.
- Four web workflows have an owned scheduler with persisted cadence and private authentication. An opt-in Compose profile prevents accidental overlap with hosted schedules during migration.
- Web mail supports SMTP, suppression checks and a durable delivery ledger. Ambiguous delivery is held for review. Lovable email is opt-in. SMTP event/unsubscribe integration remains required before unattended campaigns are enabled.
- Container builds receive public browser settings explicitly and exclude secret env files. Production Core defaults to `/api/core`; browser URL overrides are development-only. Web server configuration is passed explicitly.
- Dependency locks are synchronized. Node builds work across shells. The Core image includes Git.
- The Lovable build wrapper is removed. Three previously hosted image assets are now served from the repository. Other storage objects still require export and migration.
- See `ALWAYS_ON_HOST.md` for the Yui/Autopilot deployment sequence. The owner confirmed there is no remote host yet; provisioning is the main remaining priority.

## Migration order

1. Keep existing production active. Identify/provision the always-on host and its private secrets. Do not connect production to an empty database.
2. Export and rehearse restoring data, users, permissions, storage bytes and auth configuration. Supply the compatible auth/REST/realtime services still used by the web app; plain Postgres does not provide them.
3. Stop old Core workers; apply Core SQL in order, including `006_memory_ownership.sql` and `007_job_leases.sql`; start the matching worker version. Apply `supabase/migrations/20260927221500_owned_mail.sql` and `20260927223000_owned_job_leases.sql` to the web backend. Do not blindly replay historical migrations that register hosted cron calls.
4. Configure inference endpoint and installed model name. Verify proxy routing, owner login, private memory and repository registration. Provision persistent Builder repository/workspace storage; base Compose does not mount a development checkout.
5. Connect the prospect source and SMTP in staging. Verify suppression, delivery events, unsubscribe processing and uncertain-delivery handling. Source provenance is not proof of current buying intent; verified listing ingestion is still needed for the complete demand engine.
6. Inventory and retire/pause hosted schedules before enabling `docker compose --profile automation up -d`. The owned scheduler invokes Autopilot hourly, demand alerts and signal follow-ups every five minutes, and lead follow-up every 24 hours. Due work runs on startup; later cadences persist in `apex-scheduler`. Run one scheduler replica.
7. Test with Windows off, then separately block Lovable services. Verify login/recovery, CRM, memory, tools, collection, interrupted jobs and mail outcomes before changing production DNS.

## Prospect source contract

`APEX_PROSPECT_SOURCE_URL` receives a POST containing `description`, `niche`, `location`, `count`, `originLat`, `originLng` and `radiusMiles`. Optional bearer credential: `APEX_PROSPECT_SOURCE_KEY`.

Return `{ "companies": [{ "name": "...", "source_url": "https://...", "website": "https://...", "industry": "...", "location": "...", "contact_email": "...", "contact_name": "...", "phone": "...", "address": "..." }] }`. Accepted records require an HTTP(S) evidence URL. Unknown fields should be null. Fit scores are not fabricated. Source and retrieval time are retained in prospect notes. The source service must enforce geographic/profile filters and return actual sourced records.

## Remaining blockers

This repair has not established a production host, live credentials, configured source collector or live provider connections. GitHub cannot prove current DNS, runtime database settings, browser overrides or cron registrations.

The independent auth/data backend, production restore, remaining storage export and serving, SMTP event/unsubscribe integration, full authorized Core CRUD, inference hosting, independent MCP tooling, Builder workspace deployment, release/rollback pipeline, off-host backups and live monitoring remain unfinished. Core media/task/quote placeholders remain placeholders.

Do not describe this branch as a complete migration or claim that Apex is already operating independently in production.

## Checks

Web: `npm ci`, `npm run typecheck`, `npm run test:production`, `npm run build:node`. Core: `npm ci`, `npm run typecheck`, `npm test`.

The reliability test executes queue/memory SQL against embedded PostgreSQL (PGlite). It covers interrupted claims, fencing, exhausted retries and private memory isolation. It does not replace a live multi-process test or restore rehearsal. SMTP tests use a fake transport and ledger and send no email.

## Existing native Yui recovered

The owner's custom PyTorch runtime was found in a separate modified local checkout and imported as `apex-mind-native` without altering that checkout. No Ollama dependency was added. Model checkpoints remain outside Git. Native HTTP guards pass, and the imported runtime loads the existing checkpoint successfully. The checkpoint fails three basic raw-model capability samples; see its README for measured limits. Do not treat successful startup as validated autonomous reasoning.

Google sign-in now uses the configured backend directly; the Lovable auth broker and preview session bridge were removed. Configure the Google provider and allowed redirect URLs on the replacement auth backend before cutover. The production web build, typecheck and four web tests pass after this change. Live Google OAuth has not been tested against a replacement backend.
