DO $$
DECLARE
  r RECORD;
  keep_names text[] := ARRAY[
    'has_role','is_org_member','is_assigned_employee','is_conversation_participant',
    'user_has_pricing_access','project_org',
    'sign_agreement','convert_pricing_request_to_project','convert_roadmap_item_to_project',
    'convert_recommendation_to_project','purge_demo_data','seed_demo_data',
    'compute_project_health','compute_organization_health'
  ];
BEGIN
  FOR r IN
    SELECT n.nspname AS schema_name,
           p.proname AS func_name,
           pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prosecdef = true
      AND NOT (p.proname = ANY(keep_names))
  LOOP
    EXECUTE format(
      'REVOKE EXECUTE ON FUNCTION %I.%I(%s) FROM authenticated',
      r.schema_name, r.func_name, r.args
    );
  END LOOP;
END$$;