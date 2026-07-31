CREATE OR REPLACE FUNCTION public.am_i_platform_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
     AND EXISTS (
       SELECT 1 FROM public.user_roles
       WHERE user_id = auth.uid() AND role = 'platform_owner'
     )
$$;

REVOKE ALL ON FUNCTION public.am_i_platform_owner() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.am_i_platform_owner() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.my_permissions()
RETURNS SETOF text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT rp.permission_key
  FROM public.role_permissions rp
  WHERE rp.allowed
    AND auth.uid() IS NOT NULL
    AND (
      public.am_i_platform_owner()
      OR EXISTS (
        SELECT 1 FROM public.user_roles ur
        WHERE ur.user_id = auth.uid() AND ur.role = rp.role
      )
    )
$$;

REVOKE ALL ON FUNCTION public.my_permissions() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_permissions() TO authenticated, service_role;
