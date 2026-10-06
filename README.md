# Apex Flow Solutions Digital HQ

The Digital HQ is the existing Apex Flow Solutions web application and the front door to the Apex-owned Core and Yui systems. This repository is the source of truth for application code.

## Architecture

- **Web application:** TanStack Start, React, and TypeScript.
- **Apex Core:** Hono API and Postgres-backed services under `apex-core/`.
- **Yui native runtime:** Python components under `apex-mind-native/`.
- **Self-hosted services:** Docker Compose definitions in `docker-compose.yml`; deployment notes are in [`docs/self-hosting.md`](docs/self-hosting.md) and [`docs/cloudflare-deployment.md`](docs/cloudflare-deployment.md).

## Development

Prerequisites: Node.js, npm, and the dependencies declared in `package-lock.json`.

```sh
npm ci
npm run dev
```

Useful checks:

```sh
npm run typecheck
npm run test:production
npm run build
```

Apex Core has its own test and typecheck commands:

```sh
cd apex-core
npm test
npm run typecheck
```

## Self-hosted stack

Review [`docs/self-hosting.md`](docs/self-hosting.md), [`docs/DATABASE_ARCHITECTURE.md`](docs/DATABASE_ARCHITECTURE.md), and [`docs/ALWAYS_ON_HOST.md`](docs/ALWAYS_ON_HOST.md) before starting services. The Compose stack includes Postgres, Redis, MinIO-compatible object storage, Apex Core, the web application, and optional automation services. Supply configuration through an untracked local environment file; never commit credentials.

For a manual Cloudflare build and deployment, use the existing npm scripts only after confirming the target account and environment:

```sh
npm run build:cloudflare
npm run deploy:cloudflare
```

A deployment, DNS change, service cutover, or production data migration requires its own explicit owner authorization and verified rollback plan.

## Repository map

- `src/` — web routes, UI, integrations, and server functions.
- `apex-core/` — Core API, provider layer, worker, SQL, and tests.
- `apex-mind-native/` — local Yui runtime and native interfaces.
- `supabase/migrations/` — historical schema and migration source; inspect migration and cutover guidance before applying anything.
- `deploy/` — reverse-proxy and hosting configuration.
- `docs/` — architecture, security, operations, and migration notes.
