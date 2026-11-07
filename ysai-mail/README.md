# YSAI Mail — standalone mailbox + cross-device identity (staging)

The product name is provisional until the owner chooses the final brand.
This is an **isolated mail-server foundation**, not a claim that a public
email domain has already been activated.

## The real protocol architecture
- Stalwart serves SMTP (outbound/inbound), IMAP, JMAP (mailbox API), and
  OpenID Connect authentication from the **same verified account**.
- YSAI Desktop signs in through OAuth2 Authorization Code + PKCE in an
  external browser; JMAP reads/writes that account's real mailbox.
- Apex Core optionally validates access tokens with the mail server's
  /auth/userinfo endpoint. It maps the stable provider subject to a
  namespaced user UUID. No email string by itself authenticates anyone.
- To grant platform-owner permission to a new mail account, the existing
  locally authenticated owner must explicitly enroll it. Once enrolled,
  a login on another device receives the same Core identity, subject to
  the server being reachable and the device signing in.
- Other users do not automatically inherit owner permissions.

## Local setup (does not affect Apex mail)
1. Install Docker Desktop; then run:
   `docker compose -f ysai-mail/compose.yml up -d`
2. Open `http://127.0.0.1:18080/admin`.
3. Find the temporary admin credential in your *local* container logs:
   `docker logs ysai-mail-local`.
   Never paste this password, bearer tokens or private keys into chat/Git.
4. Complete the Stalwart setup wizard for a domain **you own** and create
   a separate non-admin mailbox with credentials and MFA.
5. Configure an HTTPS URL such as `https://mail.your-domain.example`
   **before enabling remote device access**. On Core set
   `YSAI_MAIL_OIDC_ISSUER=https://mail.your-domain.example`.
6. In YSAI Desktop connect to the Core and open **YSAI Mail**.
   Sign in with the mailbox. To enroll platform owner privileges, use
   the existing protected local owner bootstrap credential and the
   separate **Link verified mailbox to owner** action.
7. Only after HTTPS, domain ownership, DNS, SPF, DKIM, DMARC, PTR,
   inbound/outbound SMTP connectivity, abuse control and backups are
   verified: open mail ports and carefully migrate traffic.

## Why Gmail, Yahoo and Outlook will work
Their mail systems exchange messages over standard SMTP. A mailbox you
actually provision on a domain can send and receive messages with these
providers once real MX/DNS, proper TLS, deliverability and email authentication
are configured. OneDrive is a file-storage platform, not an email service;
the Microsoft mail recipients are Outlook.com / Hotmail / Microsoft 365.

## Cross-device sign-in security
Email address != authenticated identity. Devices need OAuth login and the Core
needs a reachable HTTPS endpoint. On the local-only Core, mobile devices
cannot use `127.0.0.1:8787` to reach your Windows PC.
For production, use a private HTTPS domain, device sessions, MFA, monitored
refresh-token rotation, revocation, audit logs and tested account recovery.
**Do not reuse the local bootstrap owner token on phones or public websites.**

## Implementation boundaries
The local Compose exposes only the bootstrap admin web port on loopback.
No port 25, 465, 587, 993 or 443 is exposed to the internet.
No existing Apex MX, SPF or DKIM record is changed.
Stalwart must be configured before OAuth and JMAP can work.
YSAI does not silently create a mailbox from an unverified string.
