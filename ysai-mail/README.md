# Axiom Mail — YSAI mail provider

**Identity:** Axiom Mail (`axiommail.org`), integrated with YSAI's
verified identity and workspace system. The domain must be owned and
configured before mailboxes or addresses can work publicly.

## Deliverables
- `compose.yml` — isolated local Stalwart mail-server experiment.
- `production/compose.yml` — deployment on a real mail VPS, with SMTP,
  IMAP, and JMAP/OAuth ports and persistent configuration/data volumes.
- `production/DEPLOY.md` — detailed deployment, account setup, security,
  mail deliverability, tests and YSAI identity linking.
- `cloudflare/DNS-PLAN.md` — DNS-only mail host and actual MX/SPF/DKIM/DMARC
  records to configure, with no guessed IPs or keys.
- `cloudflare/site/index.html` — Cloudflare Pages-ready landing page.
- `scripts/check-dns.mjs` — read-only DNS readiness checks.\n- `scripts/cloudflare-dns.mjs` — safe dry-run-first Cloudflare DNS create-only tool; see `cloudflare/SAFE-DNS-AUTOMATION.md`.

## Architecture
- `axiommail.org`: public site, hosted on Cloudflare Pages.
- `mail.axiommail.org`: DNS-only dedicated mail VPS for SMTP, IMAP,
  JMAP, OAuth and persistent mailbox storage.
- `app.axiommail.org`: future signed-in browser mail application.
- `core.axiommail.org`: future separate publicly hosted, hardened
  YSAI Core endpoint. Do not expose a bootstrap-secret local Core.
- `admin@axiommail.org`, `support@axiommail.org`, and per-user
  `yourname@axiommail.org`: real accounts created inside the mail
  administrator after domain ownership and server setup. The `#`
  form can be a UI alias but not an SMTP email address.

**No MX/DNS records or real mailboxes are changed by committing these files.**

## Staging
1. Start Docker Desktop.
2. From the repo root run `docker compose -f ysai-mail/compose.yml up -d`.
3. Open `http://127.0.0.1:18080/admin` and follow the current Stalwart
   setup wizard. The one-time administrator password appears in
   `docker logs axiom-mail-local` **on your computer only**.
4. Local mode does NOT expose SMTP/IMAP/HTTPS publicly.
5. To stop only staging without deleting its data:
   `docker compose -f ysai-mail/compose.yml stop`.

## Real deployment
Read `production/DEPLOY.md` and `cloudflare/DNS-PLAN.md` before
creating public records. Do not replace existing Apex MX.
Axiom Mail's independent OIDC identity verifies a real mailbox and links
to the owner only through a separate protected enrollment step.
An email address alone never authenticates or grants an owner role.

## Official references
- https://stalw.art/docs/install/platform/docker/
- https://stalw.art/docs/http/jmap/
- https://stalw.art/docs/auth/oauth/endpoints/
- https://developers.cloudflare.com/dns/troubleshooting/email-issues/
- https://developers.cloudflare.com/email-service/
