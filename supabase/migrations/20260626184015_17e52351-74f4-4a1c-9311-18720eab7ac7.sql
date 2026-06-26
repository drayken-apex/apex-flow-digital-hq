
REVOKE EXECUTE ON FUNCTION public.compute_organization_health(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.compute_project_health(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.compute_organization_health(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.compute_project_health(uuid) TO authenticated, service_role;
