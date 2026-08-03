-- The owner-only access rules on every owner table call these helpers, so the
-- signed-in role must be able to execute them or the policies themselves fail.
GRANT EXECUTE ON FUNCTION public.is_platform_owner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.am_i_platform_owner() TO authenticated;

ALTER TABLE public.prospect_companies
  ADD COLUMN IF NOT EXISTS latitude double precision,
  ADD COLUMN IF NOT EXISTS longitude double precision,
  ADD COLUMN IF NOT EXISTS search_origin_miles double precision;