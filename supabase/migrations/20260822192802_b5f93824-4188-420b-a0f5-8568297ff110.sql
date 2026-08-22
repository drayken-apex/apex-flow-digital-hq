DROP POLICY IF EXISTS "Authenticated read integrations catalog" ON public.integrations;
CREATE POLICY "Authenticated read integrations catalog"
ON public.integrations
FOR SELECT
TO authenticated
USING (
  COALESCE(is_admin_only, false) = false
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

COMMENT ON FUNCTION public.is_manager(uuid) IS 'Verified: returns true only when _user_id = auth.uid() and a matching manager row exists in public.user_roles (not user-editable). Safe for RLS.';
COMMENT ON FUNCTION public.am_i_manager() IS 'Verified wrapper around public.is_manager(auth.uid()); role source is public.user_roles.';