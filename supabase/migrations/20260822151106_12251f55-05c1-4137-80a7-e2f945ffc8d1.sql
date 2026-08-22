REVOKE ALL ON FUNCTION public.has_builder_access(uuid) FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.can_i_build() FROM anon;
GRANT EXECUTE ON FUNCTION public.can_i_build() TO authenticated;