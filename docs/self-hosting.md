# Running Apex Flow Solutions on your own server

The app is a normal Node application once built. Nothing in the code requires
Lovable hosting — Lovable stays a place to build and preview, while production
can run wherever you want.

## 1. Build it

On the server (or any machine with Node 22+):

```bash
npm install
npm run build:node        # produces .output/ — a self-contained Node server
node .output/server/index.mjs
```

The server listens on `PORT` (default 3000). Put nginx, Caddy, or Cloudflare in
front of it for TLS and your domain.

Docker instead:

```bash
docker build -t apexflow .
docker run --env-file .env -p 3000:3000 apexflow
```

Note: builds run *inside the Lovable editor* always target Lovable's own host —
`NITRO_PRESET` is ignored there on purpose. Run `npm run build:node` on your own
machine, CI, or in the Docker image above and you get the Node output.

Other targets are one env var away, since the build uses Nitro presets:

| Target | Command |
| --- | --- |
| Plain Node / VPS / Docker | `npm run build:node` |
| Cloudflare Workers | `npm run build` |
| Any other host | `NITRO_PRESET=<preset> npm run build` |

## 2. Environment

Copy `.env.example` to `.env` and fill it in. Two rules matter:

- `VITE_*` values reach the browser. Only publishable keys belong there.
- Everything unprefixed (`SUPABASE_SERVICE_ROLE_KEY`, `LOVABLE_API_KEY`,
  `SQUARE_ACCESS_TOKEN`, email keys) stays server-side.

Set `VITE_SELF_HOSTED=true` on your server. That switch makes Google sign-in go
straight from the browser to your own auth backend instead of through Lovable's
sign-in broker. Add `https://your-domain/` (and `/auth`) to the allowed redirect
URLs in your auth backend and in the Google Cloud OAuth client.

## 3. Database and auth

The app talks to a Postgres backend over the standard Supabase API (auth, row
level security, storage). You have two paths:

1. **Your own Supabase instance** — self-host it with Docker Compose, or use a
   Supabase project you own. Apply everything in `supabase/migrations/` in
   filename order, then point the env vars at it. This is the least work: no
   application code changes at all.
2. **Bare Postgres** — you would need to replace the auth and row-level-security
   layer the whole app relies on. That is a rewrite of the data layer, not a
   config change; say the word if you want it scoped.

Migrations:

```bash
psql "$DATABASE_URL" -f supabase/migrations/<each-file-in-order>.sql
```

## 4. Moving your existing data

Dump from the current backend and restore into yours:

```bash
pg_dump --no-owner --no-privileges "$OLD_DATABASE_URL" > apex.sql
psql "$NEW_DATABASE_URL" -f apex.sql
```

Auth users come across with the `auth` schema in that dump, so passwords and the
owner account survive the move.

## 5. Scheduled work

Lead follow-up emails and the email queue run on database cron today. On your
own box either keep database cron, or point system cron at the public endpoints:

```cron
*/5 * * * * curl -fsS -X POST https://your-domain/api/public/hooks/lead-followup
```

## 6. Things that stay optional

- **AI features** (prospect research, demand scan, Ask Apex) use an
  OpenAI-compatible gateway. Keep `LOVABLE_API_KEY`, or swap
  `AI_GATEWAY_URL` plus a key from any provider you prefer.
- **Email** needs a domain you have verified for SPF/DKIM/DMARC, otherwise
  outreach lands in spam.
- **Square** is unchanged — it is your account already.

## What still runs on Lovable

Only the editor and the preview at the Lovable URLs. Keep building here, then
deploy the same commit to your server whenever you want.
