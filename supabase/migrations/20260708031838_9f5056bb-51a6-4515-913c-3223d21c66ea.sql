-- Indexes for efficient audit querying
CREATE INDEX IF NOT EXISTS platform_audit_logs_actor_idx ON public.platform_audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS platform_audit_logs_action_idx ON public.platform_audit_logs(action);
CREATE INDEX IF NOT EXISTS platform_audit_logs_created_at_idx ON public.platform_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS platform_audit_logs_target_idx ON public.platform_audit_logs(target_type, target_id);

-- Central audit logger. SECURITY DEFINER + owner-owned = bypasses RLS.
-- Swallows errors so audit failures never break the caller.
CREATE OR REPLACE FUNCTION public.log_platform_action(
  _action text,
  _target_type text DEFAULT NULL,
  _target_id text DEFAULT NULL,
  _metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.platform_audit_logs(actor_id, action, target_type, target_id, metadata)
  VALUES (auth.uid(), _action, _target_type, _target_id, COALESCE(_metadata, '{}'::jsonb));
EXCEPTION WHEN OTHERS THEN
  -- Never break the caller because of an audit failure.
  RAISE WARNING 'log_platform_action failed for action=%: %', _action, SQLERRM;
END;
$$;

-- Owner-only; RLS SELECT policy already restricts to platform owners.
REVOKE EXECUTE ON FUNCTION public.log_platform_action(text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.log_platform_action(text, text, text, jsonb) TO service_role;

-- ─────────────────────────────────────────────────────────────
-- Instrument sensitive functions with both allow + deny logging
-- ─────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.sign_agreement(_agreement_id uuid, _typed_name text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE v_org UUID; v_sig UUID; v_status public.agreement_status;
BEGIN
  SELECT organization_id, status INTO v_org, v_status FROM public.agreements WHERE id = _agreement_id;
  IF v_org IS NULL THEN
    PERFORM public.log_platform_action('agreement_sign_denied', 'agreement', _agreement_id::text,
      jsonb_build_object('reason','not_found'));
    RAISE EXCEPTION 'agreement not found';
  END IF;
  IF NOT public.is_org_member(auth.uid(), v_org) THEN
    PERFORM public.log_platform_action('agreement_sign_denied', 'agreement', _agreement_id::text,
      jsonb_build_object('reason','not_org_member','organization_id',v_org));
    RAISE EXCEPTION 'forbidden';
  END IF;
  IF v_status NOT IN ('sent','viewed') THEN
    PERFORM public.log_platform_action('agreement_sign_denied', 'agreement', _agreement_id::text,
      jsonb_build_object('reason','invalid_status','status',v_status));
    RAISE EXCEPTION 'agreement not available for signing';
  END IF;
  IF length(trim(_typed_name)) < 2 THEN
    PERFORM public.log_platform_action('agreement_sign_denied', 'agreement', _agreement_id::text,
      jsonb_build_object('reason','typed_name_too_short'));
    RAISE EXCEPTION 'typed name required';
  END IF;

  INSERT INTO public.agreement_signatures(agreement_id, user_id, typed_name)
  VALUES (_agreement_id, auth.uid(), trim(_typed_name)) RETURNING id INTO v_sig;

  UPDATE public.agreements SET status = 'accepted' WHERE id = _agreement_id;

  PERFORM public.log_platform_action('agreement_signed', 'agreement', _agreement_id::text,
    jsonb_build_object('organization_id', v_org, 'signature_id', v_sig));
  RETURN v_sig;
END;
$$;

CREATE OR REPLACE FUNCTION public.grant_admin_role(_email text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _uid uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    PERFORM public.log_platform_action('admin_role_grant_denied', 'user', NULL,
      jsonb_build_object('reason','not_admin','target_email',_email));
    RAISE EXCEPTION 'Only admins can grant admin role';
  END IF;
  SELECT id INTO _uid FROM auth.users WHERE lower(email) = lower(_email) LIMIT 1;
  IF _uid IS NULL THEN
    PERFORM public.log_platform_action('admin_role_grant_denied', 'user', NULL,
      jsonb_build_object('reason','user_not_found','target_email',_email));
    RAISE EXCEPTION 'User with email % not found', _email;
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (_uid, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;

  PERFORM public.log_platform_action('admin_role_granted', 'user', _uid::text,
    jsonb_build_object('target_email', _email));
  RETURN _uid;
END;
$$;

CREATE OR REPLACE FUNCTION public.activate_organization(_organization_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN
    PERFORM public.log_platform_action('organization_activate_denied', 'organization', _organization_id::text,
      jsonb_build_object('reason','not_admin'));
    RAISE EXCEPTION 'forbidden';
  END IF;
  UPDATE public.organizations SET relationship_status = 'active'
   WHERE id = _organization_id AND relationship_status <> 'active';
  INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description)
  VALUES (_organization_id, auth.uid(), 'organization_activated', 'Organization activated');

  PERFORM public.log_platform_action('organization_activated', 'organization', _organization_id::text, '{}'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.convert_lead_to_organization(
  _lead_id uuid,
  _flow_pillar flow_pillar DEFAULT NULL::flow_pillar,
  _relationship_status relationship_status DEFAULT 'discovery'::relationship_status,
  _organization_type organization_type DEFAULT 'other'::organization_type
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_lead public.leads%ROWTYPE;
  v_org_id UUID;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN
    PERFORM public.log_platform_action('lead_convert_denied', 'lead', _lead_id::text,
      jsonb_build_object('reason','not_admin'));
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT * INTO v_lead FROM public.leads WHERE id = _lead_id;
  IF NOT FOUND THEN
    PERFORM public.log_platform_action('lead_convert_denied', 'lead', _lead_id::text,
      jsonb_build_object('reason','not_found'));
    RAISE EXCEPTION 'lead not found';
  END IF;
  IF v_lead.organization_id IS NOT NULL THEN
    PERFORM public.log_platform_action('lead_convert_noop', 'lead', _lead_id::text,
      jsonb_build_object('organization_id', v_lead.organization_id));
    RETURN v_lead.organization_id;
  END IF;

  INSERT INTO public.organizations(name, email, phone, organization_type, flow_pillar, relationship_status, source_lead_id, created_by, summary)
  VALUES (
    COALESCE(NULLIF(v_lead.business_name,''), v_lead.full_name),
    v_lead.email, v_lead.phone, _organization_type, _flow_pillar, _relationship_status, v_lead.id, auth.uid(), v_lead.message
  ) RETURNING id INTO v_org_id;

  INSERT INTO public.organization_contacts(organization_id, full_name, email, phone, is_primary)
  VALUES (v_org_id, v_lead.full_name, v_lead.email, v_lead.phone, true);

  UPDATE public.leads SET organization_id = v_org_id, status = 'converted' WHERE id = _lead_id;

  INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
  VALUES (v_org_id, auth.uid(), 'lead_converted',
          'Lead converted to organization',
          jsonb_build_object('lead_id', _lead_id));

  PERFORM public.log_platform_action('lead_converted', 'lead', _lead_id::text,
    jsonb_build_object('organization_id', v_org_id));
  RETURN v_org_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.convert_recommendation_to_project(_recommendation_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_rec public.recommendations%ROWTYPE;
  v_project_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN
    PERFORM public.log_platform_action('recommendation_convert_denied', 'recommendation', _recommendation_id::text,
      jsonb_build_object('reason','not_admin'));
    RAISE EXCEPTION 'forbidden';
  END IF;
  SELECT * INTO v_rec FROM public.recommendations WHERE id = _recommendation_id;
  IF NOT FOUND THEN
    PERFORM public.log_platform_action('recommendation_convert_denied', 'recommendation', _recommendation_id::text,
      jsonb_build_object('reason','not_found'));
    RAISE EXCEPTION 'recommendation not found';
  END IF;
  IF v_rec.converted_project_id IS NOT NULL THEN
    PERFORM public.log_platform_action('recommendation_convert_noop', 'recommendation', _recommendation_id::text,
      jsonb_build_object('project_id', v_rec.converted_project_id));
    RETURN v_rec.converted_project_id;
  END IF;

  INSERT INTO public.organization_projects(
    organization_id, name, description, status, priority, created_by
  ) VALUES (
    v_rec.organization_id, v_rec.title, COALESCE(v_rec.summary, v_rec.reason),
    'planned', v_rec.priority, auth.uid()
  ) RETURNING id INTO v_project_id;

  UPDATE public.recommendations
     SET status = 'converted', converted_project_id = v_project_id
   WHERE id = _recommendation_id;

  INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
  VALUES (v_rec.organization_id, auth.uid(), 'recommendation_converted',
          'Recommendation converted to project: ' || v_rec.title,
          jsonb_build_object('recommendation_id', _recommendation_id, 'project_id', v_project_id));

  PERFORM public.log_platform_action('recommendation_converted', 'recommendation', _recommendation_id::text,
    jsonb_build_object('project_id', v_project_id, 'organization_id', v_rec.organization_id));
  RETURN v_project_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.convert_roadmap_item_to_project(_item_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_item public.roadmap_items%ROWTYPE;
  v_project_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN
    PERFORM public.log_platform_action('roadmap_item_convert_denied', 'roadmap_item', _item_id::text,
      jsonb_build_object('reason','not_admin'));
    RAISE EXCEPTION 'forbidden';
  END IF;
  SELECT * INTO v_item FROM public.roadmap_items WHERE id = _item_id;
  IF NOT FOUND THEN
    PERFORM public.log_platform_action('roadmap_item_convert_denied', 'roadmap_item', _item_id::text,
      jsonb_build_object('reason','not_found'));
    RAISE EXCEPTION 'roadmap item not found';
  END IF;
  IF v_item.converted_project_id IS NOT NULL THEN
    PERFORM public.log_platform_action('roadmap_item_convert_noop', 'roadmap_item', _item_id::text,
      jsonb_build_object('project_id', v_item.converted_project_id));
    RETURN v_item.converted_project_id;
  END IF;

  INSERT INTO public.organization_projects(
    organization_id, name, description, status, priority, project_type, created_by
  ) VALUES (
    v_item.organization_id, v_item.title, v_item.description, 'planned',
    v_item.priority, COALESCE(v_item.recommended_project_type, 'other'::project_type), auth.uid()
  ) RETURNING id INTO v_project_id;

  UPDATE public.roadmap_items
     SET status = 'converted', converted_project_id = v_project_id
   WHERE id = _item_id;

  INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
  VALUES (v_item.organization_id, auth.uid(), 'roadmap_item_converted',
          'Roadmap item converted to project: ' || v_item.title,
          jsonb_build_object('item_id', _item_id, 'project_id', v_project_id));

  PERFORM public.log_platform_action('roadmap_item_converted', 'roadmap_item', _item_id::text,
    jsonb_build_object('project_id', v_project_id, 'organization_id', v_item.organization_id));
  RETURN v_project_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.seed_demo_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  inserted int := 0;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    PERFORM public.log_platform_action('demo_seed_denied', 'demo_data', NULL,
      jsonb_build_object('reason','not_admin'));
    RAISE EXCEPTION 'Only admins can seed demo data';
  END IF;

  INSERT INTO public.testimonials (author_name, author_title, company, industry, quote, rating, is_published, is_demo)
  VALUES
    ('Demo: Jane Doe','Owner','Acme HVAC','HVAC','Apex transformed our intake.',5,false,true),
    ('Demo: John Roe','GM','Riverside Plumbing','Plumbing','The AI phone caught calls we used to lose.',5,false,true)
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS inserted = ROW_COUNT;

  INSERT INTO public.case_studies (slug, title, client_name, industry, summary, is_published, is_demo)
  VALUES
    ('demo-acme','Demo: Acme HVAC overhaul','Acme HVAC','HVAC','Internal demo case study.',false,true)
  ON CONFLICT (slug) DO NOTHING;

  INSERT INTO public.leads (full_name, email, source, status, message, is_demo)
  VALUES
    ('Demo Lead','demo+lead@apex.test','demo','new','Internal demo lead',true)
  ON CONFLICT DO NOTHING;

  PERFORM public.log_platform_action('demo_seeded', 'demo_data', NULL,
    jsonb_build_object('testimonials_inserted', inserted));
  RETURN jsonb_build_object('ok',true);
END;
$$;

CREATE OR REPLACE FUNCTION public.purge_demo_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  t int; c int; o int; l int;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    PERFORM public.log_platform_action('demo_purge_denied', 'demo_data', NULL,
      jsonb_build_object('reason','not_admin'));
    RAISE EXCEPTION 'Only admins can purge demo data';
  END IF;
  DELETE FROM public.testimonials WHERE is_demo = true;
  GET DIAGNOSTICS t = ROW_COUNT;
  DELETE FROM public.case_studies WHERE is_demo = true;
  GET DIAGNOSTICS c = ROW_COUNT;
  DELETE FROM public.organizations WHERE is_demo = true;
  GET DIAGNOSTICS o = ROW_COUNT;
  DELETE FROM public.leads WHERE is_demo = true;
  GET DIAGNOSTICS l = ROW_COUNT;

  PERFORM public.log_platform_action('demo_purged', 'demo_data', NULL,
    jsonb_build_object('testimonials',t,'case_studies',c,'organizations',o,'leads',l));
  RETURN jsonb_build_object('testimonials',t,'case_studies',c,'organizations',o,'leads',l);
END;
$$;
