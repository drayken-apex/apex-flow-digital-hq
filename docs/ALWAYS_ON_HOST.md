# Always-on Yui and Autopilot

## Priority

The owner confirmed there is no remote server yet. The first outcome is Yui and Autopilot operating while the Windows PC is off. The broader repair backlog remains in OWNED_STACK_REPAIR.md.

The owner requires no paid hosting or services. Use existing owned hardware and self-hosted software. Do not provision paid cloud infrastructure or introduce paid inference dependencies. Electricity and internet are still required. If the Windows PC is the only available machine, it must remain on; software cannot continue running on powered-off hardware. The separately mentioned terminal server has not yet been identified as a separate physical machine.

## First deployment

Inventory an existing spare computer, mini PC, NAS or server that can stay powered on. Choose the operating system, container setup and local model after checking its CPU, RAM, GPU and available disk space. Use persistent storage and restart policies. Model performance must be measured on that hardware; an untested machine is not a capacity guarantee.

The first release can retain the existing compatible auth/data service while moving the web app, Core and scheduler to the server. This is a transitional deployment, not full independence. Core needs access to the actual business schema and owner identities; an empty local database cannot replace production data. A full owned backend requires compatible auth, REST, realtime and a rehearsed data restore.

Yui uses an explicitly configured always-on inference endpoint and durable memory. Autopilot uses persisted configuration, a renewable execution lock and a private scheduler. Independent prospect collection also needs an actual source collector configured behind the documented connector. SMTP needs sender verification, suppression and unsubscribe/event processing before unattended outreach.

## Before provisioning

- Identify the existing always-on device and its hardware. No server has been purchased or created.
- Choose a locally hosted model that fits the device. Keep the existing production domain active during verification.
- Store service credentials on the server, never in Git or browser settings.

## Deployment gates

1. Prepare the chosen existing host without erasing its current data. Verify network reachability and administrative access. Keep databases and internal services private; establish HTTPS before exposing the app publicly.
2. Install Docker with Compose, clone the reviewed Git branch, and populate the server environment from `.env.example`.
3. Connect or restore the existing backend. Apply the new mail and execution-lock migrations there. Apply Core SQL in order to its verified database. Preserve backups before migration.
4. Build and start the web/Core services with automation disabled. Verify owner login, Yui memory isolation, a real inference response and reconnect after a service restart.
5. Configure the real prospect source and mail provider. Run a controlled Autopilot cycle with outbound sending disabled; inspect sources, stage results and errors.
6. Retire duplicate hosted schedules, then enable the automation profile. Verify one run at a time and recovery from interrupted work.
7. Reboot the host and power off the Windows PC. Confirm HTTPS, Yui and scheduled work continue. Review delivery outcomes before enabling unattended sending.
8. Configure off-host backups, a restore rehearsal and external uptime checks before production cutover.

## Zero-cost constraints

Paid cloud hosting is excluded by the owner's instruction. Free cloud offers are not a substitute for the requested owned hardware architecture.

The final stack must replace hosted auth/data dependencies, inference, prospect sources and mail dependencies where required. Existing connectors do not establish that their services are free or self-hosted. Reliable external mail delivery and public inbound access depend on the available internet connection and domain configuration; verify these before claiming unattended outreach works.

No separate always-on machine has been accessed or deployed in this repair.
