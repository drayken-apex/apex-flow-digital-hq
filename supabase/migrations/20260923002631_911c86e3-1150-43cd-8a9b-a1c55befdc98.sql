-- Phase 2 security repair: privileged functions must not be callable by the
-- roles that have no business calling them. Every remaining SECURITY DEFINER
-- function kept callable by signed-in users is an RLS helper or an RPC that
-- authorizes the caller internally (audited individually).

-- 1. Builder access probes: an anonymous visitor could ask whether ANY user id
--    has code-builder access. Server code uses service_role; the app UI calls
--    can_i_build() as a signed-in user only.
REVOKE EXECUTE ON FUNCTION public.has_builder_access(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_builder_access(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.has_builder_access(uuid) FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.can_i_build() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.can_i_build() FROM anon;
GRANT EXECUTE ON FUNCTION public.can_i_build() TO authenticated;

-- 2. sync_prospect_outcome() is a TRIGGER function. It was reachable as an RPC
--    by anonymous callers, which is never correct.
REVOKE EXECUTE ON FUNCTION public.sync_prospect_outcome() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.sync_prospect_outcome() FROM anon;
REVOKE EXECUTE ON FUNCTION public.sync_prospect_outcome() FROM authenticated;

-- 3. Regression guard: prove the authorization rules above hold, and that the
--    RLS helper functions signed-in users legitimately need stay callable.
--    Fails the migration loudly rather than silently drifting.
DO $$
DECLARE
  bad text;
BEGIN
  SELECT string_agg(p.proname, ', ')
    INTO bad
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public'
     AND p.prosecdef
     AND has_function_privilege('anon', p.oid, 'execute');
  IF bad IS NOT NULL THEN
    RAISE EXCEPTION 'Anonymous callers can still execute privileged functions: %', bad;
  END IF;

  IF has_function_privilege('authenticated', 'public.has_builder_access(uuid)', 'execute')
     OR has_function_privilege('authenticated', 'public.sync_prospect_outcome()', 'execute') THEN
    RAISE EXCEPTION 'Server-only functions are still callable by signed-in users';
  END IF;

  IF NOT (has_function_privilege('authenticated', 'public.has_role(uuid, app_role)', 'execute')
      AND has_function_privilege('authenticated', 'public.am_i_platform_owner()', 'execute')
      AND has_function_privilege('authenticated', 'public.can_i_build()', 'execute')) THEN
    RAISE EXCEPTION 'Legitimate access-check functions were revoked — this would break sign-in and the console';
  END IF;
END $$;