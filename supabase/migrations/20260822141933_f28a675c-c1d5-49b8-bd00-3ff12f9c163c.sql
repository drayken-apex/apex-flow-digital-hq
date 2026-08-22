REVOKE ALL ON FUNCTION public.route_prospect_demand_signal() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.acquire_job_lease(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.acquire_job_lease(text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.route_prospect_demand_signal() TO service_role;
