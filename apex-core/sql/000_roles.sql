-- Self-hosted role bootstrap.
--
-- The hosted platform provides the anon / authenticated / service_role roles.
-- A self-hosted Postgres does not, so the later files' GRANT statements would
-- fail. This file creates them if they are missing and is safe to re-run.
-- It is a no-op on the hosted database, where the roles already exist.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin noinherit bypassrls;
  end if;
end
$$;

grant usage on schema public to anon, authenticated, service_role;
