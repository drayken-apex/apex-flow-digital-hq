# Axiom Mail — optional safe Cloudflare DNS automation

**Default mode is read-only.** The script only creates missing mail DNS
records for an already owned `axiommail.org` zone, after explicit manual
launch gates. It never creates a mailbox, obtains a VPS, buys a domain,
updates other domains or deletes/overwrites existing DNS.

### Prerequisites
1. Control the actual `axiommail.org` Cloudflare zone.
2. Have a VPS with static PUBLIC IPv4, valid TLS, open SMTP port 25
   both ways, matching PTR and a configured Stalwart server.
3. Copy your **real** DKIM selector and public key from Stalwart.
4. Make a **zone-restricted Cloudflare API token** with DNS:Edit and
   Zone:Read permissions. Do not use the global account API key.
5. Put credentials and real addresses into shell environment variables
   (on your own machine; never commit or paste secrets).

Example environment variables for the terminal:
```sh
export CLOUDFLARE_API_TOKEN='...from restricted Cloudflare token...'
export CLOUDFLARE_ZONE_ID='...32-character zone ID...'
export AXIOM_MAIL_PUBLIC_IP='...actual public IPv4 of your VPS...'
export AXIOM_DKIM_SELECTOR='...selector from Stalwart...'
export AXIOM_DKIM_TXT='v=DKIM1; ...public key from Stalwart...'
```
These are only placeholders; they must be replaced locally.

### Step 1: preview planned changes — no writes
```sh
node ysai-mail/scripts/cloudflare-dns.mjs
```
The script verifies zone ownership through Cloudflare, reads existing
records, and reports creations/skips/conflicts. If existing MX/SPF or
mail-host proxy records conflict, it blocks all changes. It does not
try to merge SPF or replace existing Cloudflare Email Routing.

### Step 2: apply only AFTER server and domain checks
```sh
node ysai-mail/scripts/cloudflare-dns.mjs \
  --apply --confirm-domain=axiommail.org --mail-server-verified
```
This sends create requests for missing mail A, MX, SPF, DKIM and DMARC
records, *never destructive updates*.
Use the read-only `check-dns.mjs` afterward and test Gmail/Yahoo/Outlook
both ways, including spam folder and SPF/DKIM/DMARC alignment.

An API token is not bundled in the deployment ZIP. Keep one-person access
to Cloudflare secured by MFA, and revoke the automation token if leaked.

Docs: https://developers.cloudflare.com/api/resources/dns/subresources/records/methods/create/
