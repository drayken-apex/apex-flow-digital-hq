-- Verified identity on every audited developer action.
--
-- The audit log already stored the actor's user id. Owner authorization is now
-- resolved server-side from authoritative role data, so the audit row also
-- records the email, the resolved role, the organization and which credential
-- proved the identity. Nothing here is supplied by the browser.

alter table public.apex_developer_actions
  add column if not exists actor_email text,
  add column if not exists actor_role text,
  add column if not exists organization_id uuid,
  add column if not exists auth_source text;

comment on column public.apex_developer_actions.actor_role is
  'Role resolved server-side at the time of the action (for example platform_owner).';
comment on column public.apex_developer_actions.auth_source is
  'How the identity was proven: apex_session (existing Apex login) or bootstrap_token (emergency fallback).';

grant select, insert on public.apex_developer_actions to authenticated;
grant all on public.apex_developer_actions to service_role;
