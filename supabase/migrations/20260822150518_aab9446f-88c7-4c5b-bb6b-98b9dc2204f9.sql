REVOKE ALL ON FUNCTION public.alert_priority_demand_signal() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.alert_priority_demand_signal() TO service_role;