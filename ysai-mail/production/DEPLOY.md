# Deploy Axiom Mail with Cloudflare DNS + an independent mail VPS

**Status: deployment-ready configuration files, NOT an activated domain.**

## Prerequisites
1. Register and prove control of `axiommail.org`. Add the domain to your
   Cloudflare account or point nameservers there from the registrar. Check
   existing records before making any changes.
2. Obtain a Linux VPS with **static public IPv4**, persistent storage,
   SSH key administration, full inbound and outbound port 25, and PTR/rDNS
   control. Residential ISPs and many low-cost cloud providers block SMTP.
   Do not run a public mail provider on a typical Windows apartment PC.
3. Install Docker Engine and Docker Compose v2 on the VPS, update OS packages,
   set up a firewall, SSH key-only access and reliable offsite backups.
4. Check free disk space, certificate issuance and email abuse reporting.

## Step 1: bring up the separate mail service
Copy only `ysai-mail/production/compose.yml` onto the VPS, preserve its
directory structure, and run:
```sh
docker compose -f compose.yml config
docker compose -f compose.yml pull
docker compose -f compose.yml up -d
docker compose -f compose.yml ps
docker logs axiom-mail --tail=100
```
The server initializes in its own Docker volumes, *not Apex*.
Do not publish the one-time setup password from the logs.

## Step 2: secure first-time setup
Create an SSH tunnel from your own computer:
```sh
ssh -L 18080:127.0.0.1:18080 YOUR_SERVER_LOGIN@YOUR_VPS_IP
```
Then open `http://127.0.0.1:18080/admin` on **your computer** and
complete the current Stalwart setup wizard. Configure:
- Domain `axiommail.org` and host `mail.axiommail.org`.
- Postmaster administrator separate from mail users, MFA and strong unique
  credentials. Admin is a *role*, not an email-address privilege.
- Mailboxes `admin@axiommail.org`, `support@axiommail.org`, and optional
  `yourname@axiommail.org`, plus a `dmarc@axiommail.org` reporting
  mailbox or alias before enabling DMARC `rua` reports; create real accounts with mailbox quotas,
  passwords/passkeys as supported, and recoverable MFA.
- Spam protection, anti-relay, account signup/approval, per-user send limits
  and retention policies.
- Automatic public TLS cert via supported ACME method (DNS-01 with narrow
  Cloudflare DNS token, or TLS-ALPN-01 when mail A is DNS-only and port 443
  reaches Stalwart). Restrict requested names to ones that resolve to mail VPS.
- Optional dedicated authenticated SMTP relay for outbound if the host's
  IP reputation or outbound port 25 is problematic.

The published Stalwart docs use `/etc/stalwart` for config and
`/var/lib/stalwart` for mail storage in v1; the included Compose preserves
both. The setup port 8080 is loopback-only and should be disabled after
secure HTTPS is verified.

## Step 3: Cloudflare DNS
Use `../cloudflare/DNS-PLAN.md`. Replace placeholders with actual mail
VPS IP and DNS records **from your Stalwart setup**, not guessed values.
Set PTR at your VPS host, not inside Cloudflare.

Domain apex and www can be connected to a Cloudflare Pages project from
the `ysai-mail/cloudflare/site` directory. Mail transport stays DNS-only.

## Step 4: validation
Run from a network that can resolve public DNS:
```sh
node ysai-mail/scripts/check-dns.mjs axiommail.org YOUR_VPS_IP
```
Review public certificate and SMTP/IMAP connection tests, send a real
message from Axiom to Gmail/Yahoo/Outlook and reply, inspect message
headers for SPF/DKIM/DMARC passes. Never count a queued message as delivered.

## Step 5: connect Yui identity across devices
- Set `YSAI_MAIL_OIDC_ISSUER=https://mail.axiommail.org` on the separate
  YSAI Core instance **only after mail server HTTPS/OAuth works**.
- Apply `apex-core/sql/009_ysai_mail_identity.sql` to the existing local
  Core database if it predated this migration (new local databases include it).
- Sign in with a verified Axiom mailbox using YSAI Desktop.
- Link exactly one owner identity using the existing protected bootstrap
  credential through the app's deliberate enrollment workflow.
- A public YSAI Core must use HTTPS, server-side session revocation, device
  management, MFA and **must not expose its emergency bootstrap credential**.
  Local `127.0.0.1` does not resolve to the same PC on other devices.

## Operational gates
Provide quotas, spam/virus filtering, incident response, offsite encrypted
backup and restore drills, sender reputation monitoring, and a clear abuse
contact before opening public signups. Implement rate limiting and review new
accounts to prevent open-relay abuse. Keep existing Apex MX/DNS unchanged.

Reference: https://stalw.art/docs/install/platform/docker/
