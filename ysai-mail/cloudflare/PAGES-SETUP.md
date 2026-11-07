# Publish the Axiom Mail website with Cloudflare Pages

The folder `ysai-mail/cloudflare/site/` contains a responsive static
Axiom Mail landing page. **It is not a live webmail login form** and it does
not collect or store passwords.

1. Confirm that you have registered and own `axiommail.org`.
2. Cloudflare Dashboard > Websites > Add domain (if not present). If the
   domain was registered elsewhere, update its nameservers at the registrar
   to the two nameservers Cloudflare assigns. Do not use guessed nameservers.
3. Cloudflare Dashboard > Workers & Pages > Create > Pages.
   Import the GitHub project `drayken-apex/apex-flow-digital-hq`.
4. Build settings: Framework preset **None**, build command **empty**,
   output directory **ysai-mail/cloudflare/site**. Use branch
   `ysai/unified-runtime-integration` for staging; do NOT merge Apex main
   or deploy unrelated production changes.
5. Preview the assigned `*.pages.dev` URL and verify no account login,
   signup or mailbox-delivery claim appears.
6. Pages project > Custom domains > Add `axiommail.org` and `www.axiommail.org`.
   Follow the DNS records shown by Cloudflare for the website only.
7. The mail host `mail.axiommail.org` is a **separate DNS-only A record**,
   with MX pointing to it and a real mail VPS behind it; never attach the
   mail hostname to Pages or proxy its SMTP/IMAP traffic.
8. After the actual mail infrastructure is running, replace the staged
   landing's coming-soon wording with live links and verified account
   provisioning. A browser webmail application requires an audited OIDC/JMAP
   frontend and server CORS configuration; it is not included yet.

Official Pages docs:
https://developers.cloudflare.com/pages/configuration/custom-domains/
\n### Faster manual website preview\n\nYou may instead choose **Pages Direct Upload**, then drag and drop the\nseparate `Axiom-Mail-Cloudflare-Pages.zip` file from this conversation.\nThat ZIP has `index.html` at its root. This deploys the landing site only,\nnot a functioning mailbox. **Note:** a Direct Upload Pages project cannot\nlater be converted to Git integration; create a separate Git-connected Pages\nproject if automatic source deployments matter.\n\nOfficial direct upload: https://developers.cloudflare.com/pages/get-started/direct-upload/\n