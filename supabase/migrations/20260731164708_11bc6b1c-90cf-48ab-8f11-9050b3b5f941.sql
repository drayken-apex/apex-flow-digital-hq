DROP POLICY IF EXISTS "Only platform owners can manage permissions" ON public.role_permissions;

CREATE POLICY "Only platform owners can manage permissions"
ON public.role_permissions
FOR ALL
TO authenticated
USING (public.am_i_platform_owner())
WITH CHECK (public.am_i_platform_owner());
