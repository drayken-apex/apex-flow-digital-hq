# Users & Access page (Owner Console)

A new **Users** page where you can see every person on the platform, review exactly what their role lets them do, and change their roles and assignments.

## What you'll get

**Users list — `/admin/users`** (nav item next to Permissions)
- Every account with name, email, position/job title, current roles, and organization.
- Search by name/email and filter by role (Owner, Administrator, Manager, Team Member, Partner, Organization Owner) plus "no role assigned".
- Click any row to open that person's detail page.

**User detail — `/admin/users/{id}`**
1. **Identity** — name, email, phone, job title, account created, last sign-in.
2. **Roles** — toggle roles on/off (Administrator, Manager, Team Member, Partner, Organization Owner). Only you as Platform Owner can grant Administrator or Manager. Platform Owner role can't be removed from you.
3. **Effective permissions** — read-only view of every console section and workspace action, showing allowed/blocked based on their roles, with a note that these come from the Permissions page.
4. **Assignments**
   - Organization memberships: add/remove the organizations they belong to.
   - Project assignments: add/remove projects they're assigned to work on (team members).
   - Position/job title: editable using the existing position list.
5. **Account actions** — send password setup email or reset to the temporary password (reuses the existing account-email controls).

Every role change and assignment change is written to the audit log.

## Technical notes

- Server functions in `src/lib/admin-users.functions.ts` (`listPlatformUsers`, `getPlatformUser`, `setUserRoles`, `setUserPosition`, `setUserOrganizations`, `setUserProjects`), all behind `requireSupabaseAuth`, verifying `is_platform_owner`/`has_role(admin)` inside the handler before loading `supabaseAdmin` for Auth Admin reads (emails, last sign-in).
- Elevated grants (`admin`, `manager`, `platform_owner`) rejected unless caller is platform owner; `platform_owner` never removable via this UI.
- Reads/writes go through `user_roles`, `profiles`, `organization_members`, `organization_employees`, `project_employees`; mutations call `log_platform_action`.
- Effective permissions computed from `role_permissions` for the user's roles (no new table).
- Routes: `src/routes/_authenticated/admin/users.index.tsx` and `users.$id.tsx`, `ssr: false`, owner/admin `beforeLoad` gate matching `permissions.tsx`; nav entry added in `admin/route.tsx` and a dashboard quick-action tile.
- Existing styling patterns reused (surface-card, silver tokens); no schema migration needed.
