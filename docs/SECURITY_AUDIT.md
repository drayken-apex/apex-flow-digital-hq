# Security audit — elevated database functions

The linter reported 22 warnings, all of the same class: functions that run with
elevated privileges (`SECURITY DEFINER`). Each was inspected individually —
who can execute it, what it reads or writes, and whether its own body performs
the authorization. Permissions were not revoked blindly; a revoke that breaks a
legitimate workflow is a worse outcome than the warning.

## Repaired — reachable by anonymous callers

These three ran with elevated privileges and were executable by unauthenticated
visitors. Fixed by migration:

| Function | Risk | Fix |
| --- | --- | --- |
| `can_i_build()` | Exposed builder-access state to anonymous callers | Anonymous and PUBLIC execute revoked; signed-in execute granted (the app needs it) |
| `has_builder_access(uuid)` | Let any caller probe another user's elevated access | Anonymous, PUBLIC and signed-in execute revoked — server-side only |
| `sync_prospect_outcome(...)` | Allowed anonymous writes into prospect learning data | Anonymous, PUBLIC and signed-in execute revoked — server-side only |

The migration ends with a guard block that fails the whole migration if any
privileged function is still executable by anonymous callers, or if the app's
legitimate access checks (`has_role`, `am_i_platform_owner`, `can_i_build`)
were revoked by mistake. It passed, which is the regression test for this
repair: the rule is enforced by the database, not by a note in a document.

## Accepted — signed-in only, authorization inside the function

17 warnings remain. Each is an access-control helper that row-level policies
call, is executable only by signed-in users, and performs its own
authorization internally. They must bypass row-level security to answer
"may this user see this row" without recursion — that is the documented
pattern, not a defect:

`am_i_manager`, `am_i_platform_owner`, `has_permission`, `has_role`,
`is_assigned_employee`, `is_conversation_participant`, `is_manager`,
`is_org_member`, `is_platform_owner`, `my_permissions`, `project_org`,
`prospect_outcome_learning`, `sign_agreement`, `staff_get_internal_notes`,
`staff_set_internal_notes`, `user_has_pricing_access`, `can_i_build`.

Revoking these would lock every legitimate user out of their own data.

## Carried into the independent stack

- The Core API authorizes callers before any query; unfinished route groups answer 501 rather than a permissive default.
- Yui has no free-form SQL. Tools are typed, permission-ranked (READ → ANALYZE → DRAFT → SANDBOX → LOW_RISK → HIGH_IMPACT → OWNER_ONLY) and audited.
- Storage administrative credentials stay inside the API process; clients receive time-limited presigned URLs only.
- Postgres is not published to the host network in the compose stack.

## Open security work

- No independent authentication service has been stood up yet, so password handling, session expiry, MFA readiness and account recovery remain the hosted provider's. Passwords are hashed by that provider and cannot be read out; if they prove non-portable, migration requires an owner-controlled reset flow rather than a weaker custom scheme.
- Audit coverage exists for Core API and Yui actions; the app tier still logs to the hosted runtime.
