# Yui Zero-Credit Handoff

How to run Apex and keep developing through Yui when Lovable is unavailable.
Nothing in this document requires Lovable, its agent, its AI, or its credits.

---

## 1. Start the system

All commands run on the machine that holds the Apex repository.

```bash
# 1. Database (PostgreSQL 15+). Either your own service:
sudo systemctl start postgresql
#    or the bundled stack (database, Redis, MinIO, API, worker, frontend, proxy):
cd /srv/apex && docker compose up -d

# 2. Apply schema (idempotent; safe to re-run)
cd /srv/apex/apex-core
for f in sql/0*.sql; do psql "$DATABASE_URL" -f "$f"; done

# 3. Configure
cp .env.example .env    # first time only, then fill it in (see section 4)

# 4. Apex Core API + Yui runtime + Builder (single process)
npm install --no-audit --no-fund
npm start                       # or: npm run dev   (watch mode)

# 5. Queue worker (separate process)
npm run worker

# 6. Website (only if you serve it yourself rather than through the proxy)
cd /srv/apex && npm install && npm run build && npm run start
```

Confirm the API is alive:

```bash
curl -s http://127.0.0.1:8787/health
```

There is no separate "Builder service" — the Yui Builder runs inside Apex Core.

---

## 2. Open Yui Developer

Route: **`/admin/yui-developer`** (owner-only; also reachable from the owner
workspace navigation as "Yui Developer").

---

## 3. Connect

The console asks for the Apex Core address. Enter the address of *your* Apex Core
service — never a Lovable preview URL:

- same machine: `http://127.0.0.1:8787`
- another machine on the network: `http://SERVER-IP:8787`
- behind TLS with DNS configured: `https://core.yourdomain.tld`

Today Apex Core runs where you start it. If you have not published it to a
hostname, it is reachable only on that machine or LAN address — that is normal
and the console works fine that way.

Browser access is restricted server-side by `APEX_ALLOWED_ORIGINS`. Add the
origin you open the console from (for example
`https://apexflowsolutions.org`), comma-separated. Empty means same-origin only.
`*` is accepted in the development tier only.

---

## 4. Authorize as owner

Two paths, both enforced on the server:

1. **Signed-in owner session** — used automatically when available.
2. **Bootstrap owner token** — the temporary path for when independent sign-in is
   not yet built.

To use the bootstrap token:

1. Generate a value: `openssl rand -hex 32`
2. Put it in `apex-core/.env` as `APEX_OWNER_BOOTSTRAP_TOKEN`, and set
   `APEX_OWNER_EMAIL` to your owner address.
3. Restart Apex Core.
4. Paste the same value into the console's access-token field.

Rules that the server enforces: the token must be at least 32 characters, it is
compared in constant time, and it is checked on **every** privileged Builder
action — not once at login. Without it (or with a wrong value) the API returns
401 and no change can be created, edited, approved, or discarded.

This token is an owner credential equivalent to a root password. It lives only in
server configuration and in your own password manager. It is never written into
frontend source, never committed, never logged, and never displayed back to you.
**This is a temporary bootstrap method**; backlog task 1 replaces it with the
full independent identity system.

---

## 5. Verify the project registration

Apex Core registers the repository at startup from `APEX_PROJECT_PATH`. To check:

- In the console, the project selector should list **Apex Flow Solutions** with
  its repository path, branch, allowed write paths, protected paths, and
  configured commands.
- Or from a shell:

```bash
psql "$DATABASE_URL" -c "select slug, repository_path, default_branch, allowed_write_paths, protected_paths from public.apex_projects;"
```

If it is missing, set `APEX_PROJECT_PATH` to the absolute repository path and
restart. Keep `.env` files, `src/integrations`, `node_modules`, `.git`, and
deployment configuration in the protected list.

---

## 6. First command to Yui

In the console conversation panel:

> Inspect your current architecture and continue the sovereign-platform backlog
> from the highest-priority unfinished task.

The backlog is `docs/YUI_BACKLOG.md`; Yui can read it with her own repository
tools.

**In a brand-new workspace, run `install` before `test`, `typecheck`, or
`build`.** A fresh worktree has no dependencies, so the checks will honestly
fail until they are installed. The install button sits next to the other checks
in the change panel.

---

## 7. Troubleshooting

| What to inspect | How |
|---|---|
| Apex Core / Yui logs | the terminal running `npm start`, or `docker compose logs -f api` |
| Worker logs | the terminal running `npm run worker`, or `docker compose logs -f worker` |
| Overall health | `curl -s http://127.0.0.1:8787/health` — every service reports OPERATIONAL, DEGRADED, UNCONFIGURED, MIGRATION, or FAILED |
| Console-wide state | `curl -s -H "Authorization: Bearer $TOKEN" http://127.0.0.1:8787/yui/developer/console` |
| Database reachable | `psql "$DATABASE_URL" -c 'select now()'` |
| Project registry | `psql "$DATABASE_URL" -c 'select slug, repository_path from public.apex_projects'` |
| Change history | `psql "$DATABASE_URL" -c 'select change_key, status, request from public.apex_changes order by created_at desc limit 20'` |
| Command output history | `psql "$DATABASE_URL" -c 'select operation, exit_code, created_at from public.apex_change_commands order by created_at desc limit 20'` |
| Audit history | `psql "$DATABASE_URL" -c 'select action, actor_email, created_at from public.apex_developer_actions order by created_at desc limit 30'` |
| Queue backlog | `psql "$DATABASE_URL" -c 'select status, count(*) from public.apex_jobs group by 1'` |

Common causes:

- **401 on every call** — `APEX_OWNER_BOOTSTRAP_TOKEN` unset, shorter than 32
  characters, or mismatched between `.env` and the console field.
- **Browser blocked / CORS error** — the console's origin is missing from
  `APEX_ALLOWED_ORIGINS`.
- **Chat says inference is not configured** — set `APEX_INFERENCE_URL` to a local
  or third-party OpenAI-compatible endpoint. Every deterministic Developer tool
  (inspect, search, edit, test, diff, approve) works without it.
- **`queue`/`worker` FAILED** — the worker process is not running.
- **Checks fail in a new workspace** — run `install` first.

---

## 8. What is deliberately not possible yet

No merge into the main branch, no deployment, no production database mutation,
no rollback of a live service, no secret reading, no free-form terminal, no
container control. These are backlog items, not hidden features.

## Owner sign-in (added)

When you are already signed into Apex, the Developer Console sends that session
credential to Apex Core automatically. Apex Core validates it against the
configured auth issuer (`APEX_AUTH_URL` + `APEX_AUTH_PUBLISHABLE_KEY`), then
resolves your role itself from `public.user_roles`. A `platform_owner` role
grants owner-level Builder approval; anything else is denied. You normally do
not paste a token.

The bootstrap owner credential (`APEX_OWNER_BOOTSTRAP_TOKEN`) remains as the
emergency recovery path and is still validated server-side on every privileged
action.

TRANSITIONAL AUTH DEPENDENCY: session validation still calls the hosted
Gotrue-compatible auth issuer. It does not involve Lovable, but it is not
sovereign yet. Replacing it with a self-hosted identity service is the first
item in `docs/YUI_BACKLOG.md`.
