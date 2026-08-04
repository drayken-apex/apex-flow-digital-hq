DROP POLICY IF EXISTS "Signed-in users can read permissions" ON public.role_permissions;
CREATE POLICY "Admins and owners read permissions"
ON public.role_permissions
FOR SELECT
TO authenticated
USING (public.am_i_platform_owner() OR public.has_role(auth.uid(), 'admin'));