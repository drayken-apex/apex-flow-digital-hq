# Cloudflare website deployment

The website can run on Cloudflare Workers while Apex Core and local inference stay on the owner's PC. Publishing the website does not make the PC services always available.

## Build configuration

- Repository: `drayken-apex/apex-flow-digital-hq`
- Build: `npm run build:cloudflare`
- Deploy: `npm run deploy:cloudflare`
- Worker: `apex-flow-digital-hq`
- Validate the workers.dev preview before assigning apexflowsolutions.org or www.apexflowsolutions.org.
- The ordinary Node deployment remains available with `npm run build:node`.

Browser Supabase configuration must be present during the build: `VITE_SUPABASE_URL` and the publishable key expected by the application. Server credentials belong in Cloudflare secrets, never Git or public build variables. Preserve the existing production database and authentication configuration during migration.

The owned inference URL must be reachable from Cloudflare and authenticated. A localhost address on Cloudflare cannot reach the owner's PC. Do not publish the personal dashboard or computer-control endpoints. Website deployment alone does not verify Autopilot scheduling, email delivery, database migrations, or inference connectivity.

## Verified 2026-09-30

Cloudflare build passed; Wrangler deployment dry run passed (approximately 1.5 MB compressed code); local Cloudflare runtime returned HTTP 200 for the homepage. Production publication and domain cutover still require the correct GitHub repository connection and production environment configuration.
