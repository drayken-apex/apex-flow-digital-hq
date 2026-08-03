# Designate account type when sending setup emails + a Team roster page

## What you'll get

### 1. Account type on the email form (`/admin/emails`)
Before sending a password setup email, you pick who the account is:

- **Account type**: Team member, Manager, Administrator, Partner, or Customer / client contact
- **Position / job title**: dropdown of the existing title list (CEO, COO, Project Manager, Team Member, etc.), shown for internal types
- **Full name** (optional) so the roster shows a real name instead of just an email

When you send, the account is created or updated with that role and position, then the email goes out. No more accounts landing as the wrong type. Selection is required — the button stays disabled until an account type is chosen.

### 2. Team roster page (`/admin/team`)
A dedicated page listing everyone who is internal (Team member, Manager, Administrator, Partner) — separate from clients — showing:

- Name, email, position, role badges
- Whether they've ever signed in (so you can tell who still needs to set a password)
- When their last setup/reset email was sent
- Per-person buttons: **Send password setup email**, **Reset to temporary password**, and a link to their Users & Access detail page
- Tabs/filter to switch between **Team** and **Customers**, plus a search box

Nav item **Team** added to the Owner Console next to Emails, and a dashboard quick-action tile.

## Technical notes

- `src/lib/admin-account-email.functions.ts`: extend `sendAccountEmail` input with `role`, `position`, `fullName`. After invite/recovery succeeds, upsert `user_roles` for the chosen role (owner-only for admin/manager, matching existing `admin-users.functions.ts` rules), set `user_metadata.job_title`/`full_name`, and upsert `profiles.full_name`. Keep the existing `log_platform_action` audit entries and add the role to metadata.
- Reuse `PLATFORM_ROLES` and `POSITIONS` from `src/lib/team-roles.ts` for the selectors, so the wording matches the invite form.
- `src/components/admin/AccountEmailControls.tsx`: add the account-type, position, and name fields; keep both existing send actions.
- New `listTeamAccounts` server fn (or reuse `listPlatformUsers` and filter client-side) providing `lastSignInAt` plus last email-sent timestamp read from `platform_audit_logs` for the `send_password_reset` / `send_account_invite` actions.
- New route `src/routes/_authenticated/admin/team.tsx`, owner-gated the same way `emails.tsx` is, with its own `head()` metadata and `noindex`.
- Nav wiring in `src/routes/_authenticated/admin/route.tsx` and a tile in `src/routes/_authenticated/admin/index.tsx`.

No database schema changes are needed.
