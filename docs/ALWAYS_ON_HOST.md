# Always-on Yui and Autopilot

## Priority

The owner confirmed there is no remote server yet. The first outcome is Yui and Autopilot operating while the Windows PC is off. The broader repair backlog remains in OWNED_STACK_REPAIR.md.

## First deployment

Use an owner-controlled Linux virtual server with Docker, persistent storage, HTTPS and restart policies. Start planning at 4 CPU cores and 8 GB RAM for the application and workers; this is a starting estimate, not a measured capacity guarantee. Hosting a language model on that same machine needs separate sizing and load tests. Do not buy a GPU server before choosing the model and budget.

The first release can retain the existing compatible auth/data service while moving the web app, Core and scheduler to the server. This is a transitional deployment, not full independence. Core needs access to the actual business schema and owner identities; an empty local database cannot replace production data. A full owned backend requires compatible auth, REST, realtime and a rehearsed data restore.

Yui uses an explicitly configured always-on inference endpoint and durable memory. Autopilot uses persisted configuration, a renewable execution lock and a private scheduler. Independent prospect collection also needs an actual source collector configured behind the documented connector. SMTP needs sender verification, suppression and unsubscribe/event processing before unattended outreach.

## Before provisioning

- Resolve monthly budget and hosting account access. No server has been purchased or created.
- Choose a staging hostname and intended model/provider. Keep the existing production domain active during verification.
- Store service credentials on the server, never in Git or browser settings.

## Deployment gates

1. Provision the Linux host and restrict administrative access to SSH keys. Expose only HTTPS/HTTP publicly; keep databases and internal services private.
2. Install Docker with Compose, clone the reviewed Git branch, and populate the server environment from `.env.example`.
3. Connect or restore the existing backend. Apply the new mail and execution-lock migrations there. Apply Core SQL in order to its verified database. Preserve backups before migration.
4. Build and start the web/Core services with automation disabled. Verify owner login, Yui memory isolation, a real inference response and reconnect after a service restart.
5. Configure the real prospect source and mail provider. Run a controlled Autopilot cycle with outbound sending disabled; inspect sources, stage results and errors.
6. Retire duplicate hosted schedules, then enable the automation profile. Verify one run at a time and recovery from interrupted work.
7. Reboot the host and power off the Windows PC. Confirm HTTPS, Yui and scheduled work continue. Review delivery outcomes before enabling unattended sending.
8. Configure off-host backups, a restore rehearsal and external uptime checks before production cutover.

## Hosting research

Hetzner publishes small owner-managed cloud instances, including an 8 GB CX33 tier. Availability and price depend on location, taxes and current account terms. Compare the checkout total, backups and model costs against the owner's budget before provisioning.

- https://www.hetzner.com/cloud/cost-optimized/
- https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/

Research checked 2026-09-27. No hosting account or remote machine has been accessed in this repair.
