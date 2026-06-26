
-- =====================================================================
-- ENUMS
-- =====================================================================
CREATE TYPE public.automation_trigger_type AS ENUM (
  'lead_created','lead_status_changed',
  'organization_created','relationship_status_changed','flow_pillar_changed',
  'discovery_scheduled','discovery_completed',
  'roadmap_created','recommendation_approved',
  'pricing_request_created','pricing_request_approved',
  'project_created','project_status_changed','milestone_completed','document_uploaded',
  'agreement_sent','agreement_accepted',
  'invoice_sent','invoice_paid',
  'message_created'
);

CREATE TYPE public.automation_action_type AS ENUM (
  'create_notification','create_timeline_event','create_conversation','send_internal_message',
  'assign_employee','update_lead_status','update_organization_status','update_project_status',
  'create_task_placeholder','send_email_placeholder','webhook_placeholder'
);

CREATE TYPE public.automation_condition_op AS ENUM (
  'equals','not_equals','contains','greater_than','less_than','is_empty','is_not_empty'
);

CREATE TYPE public.automation_run_status AS ENUM (
  'pending','running','success','failed','partial','skipped'
);

CREATE TYPE public.automation_step_status AS ENUM (
  'pending','success','failed','skipped'
);

-- =====================================================================
-- TABLES
-- =====================================================================
CREATE TABLE public.automation_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  trigger_type public.automation_trigger_type NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  priority INTEGER NOT NULL DEFAULT 100,
  applies_to_flow_pillar public.flow_pillar,
  applies_to_relationship_status public.relationship_status,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  last_run_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.automation_rules TO authenticated;
GRANT ALL ON public.automation_rules TO service_role;
ALTER TABLE public.automation_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage automation rules" ON public.automation_rules
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.automation_triggers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id UUID NOT NULL REFERENCES public.automation_rules(id) ON DELETE CASCADE,
  trigger_type public.automation_trigger_type NOT NULL,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.automation_triggers TO authenticated;
GRANT ALL ON public.automation_triggers TO service_role;
ALTER TABLE public.automation_triggers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage automation triggers" ON public.automation_triggers
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.automation_conditions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id UUID NOT NULL REFERENCES public.automation_rules(id) ON DELETE CASCADE,
  field_path TEXT NOT NULL,
  op public.automation_condition_op NOT NULL,
  value JSONB,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.automation_conditions TO authenticated;
GRANT ALL ON public.automation_conditions TO service_role;
ALTER TABLE public.automation_conditions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage automation conditions" ON public.automation_conditions
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.automation_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id UUID NOT NULL REFERENCES public.automation_rules(id) ON DELETE CASCADE,
  action_type public.automation_action_type NOT NULL,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.automation_actions TO authenticated;
GRANT ALL ON public.automation_actions TO service_role;
ALTER TABLE public.automation_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage automation actions" ON public.automation_actions
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.automation_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id UUID REFERENCES public.automation_rules(id) ON DELETE SET NULL,
  trigger_type public.automation_trigger_type NOT NULL,
  status public.automation_run_status NOT NULL DEFAULT 'pending',
  context JSONB NOT NULL DEFAULT '{}'::jsonb,
  error_message TEXT,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  project_id UUID REFERENCES public.organization_projects(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX automation_runs_rule_idx ON public.automation_runs(rule_id);
CREATE INDEX automation_runs_status_idx ON public.automation_runs(status);
CREATE INDEX automation_runs_org_idx ON public.automation_runs(organization_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.automation_runs TO authenticated;
GRANT ALL ON public.automation_runs TO service_role;
ALTER TABLE public.automation_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read all runs" ON public.automation_runs
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Employees read runs for assigned orgs" ON public.automation_runs
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(),'employee')
    AND organization_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.project_employees pe
      JOIN public.organization_projects op ON op.id = pe.project_id
      WHERE pe.user_id = auth.uid() AND op.organization_id = automation_runs.organization_id
    )
  );
CREATE POLICY "Admins manage runs" ON public.automation_runs
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.automation_run_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES public.automation_runs(id) ON DELETE CASCADE,
  action_id UUID REFERENCES public.automation_actions(id) ON DELETE SET NULL,
  action_type public.automation_action_type NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  status public.automation_step_status NOT NULL DEFAULT 'pending',
  result JSONB,
  error_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);
CREATE INDEX automation_run_steps_run_idx ON public.automation_run_steps(run_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.automation_run_steps TO authenticated;
GRANT ALL ON public.automation_run_steps TO service_role;
ALTER TABLE public.automation_run_steps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read all run steps" ON public.automation_run_steps
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Employees read steps for visible runs" ON public.automation_run_steps
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.automation_runs r
      WHERE r.id = automation_run_steps.run_id
        AND r.organization_id IS NOT NULL
        AND public.has_role(auth.uid(),'employee')
        AND EXISTS (
          SELECT 1 FROM public.project_employees pe
          JOIN public.organization_projects op ON op.id = pe.project_id
          WHERE pe.user_id = auth.uid() AND op.organization_id = r.organization_id
        )
    )
  );
CREATE POLICY "Admins manage run steps" ON public.automation_run_steps
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TRIGGER set_automation_rules_updated_at BEFORE UPDATE ON public.automation_rules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =====================================================================
-- ENGINE
-- =====================================================================
CREATE OR REPLACE FUNCTION public.automation_eval_condition(_cond public.automation_conditions, _ctx jsonb)
RETURNS BOOLEAN LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE
  v_field TEXT;
  v_val TEXT;
  v_target TEXT;
  v_num NUMERIC;
  v_target_num NUMERIC;
BEGIN
  v_field := COALESCE(_ctx #>> string_to_array(_cond.field_path, '.'), '');
  v_target := COALESCE(_cond.value #>> '{}', '');

  IF _cond.op = 'is_empty' THEN RETURN COALESCE(v_field,'') = ''; END IF;
  IF _cond.op = 'is_not_empty' THEN RETURN COALESCE(v_field,'') <> ''; END IF;
  IF _cond.op = 'equals' THEN RETURN v_field = v_target; END IF;
  IF _cond.op = 'not_equals' THEN RETURN v_field <> v_target; END IF;
  IF _cond.op = 'contains' THEN RETURN position(v_target in v_field) > 0; END IF;
  IF _cond.op IN ('greater_than','less_than') THEN
    BEGIN
      v_num := v_field::numeric;
      v_target_num := v_target::numeric;
    EXCEPTION WHEN OTHERS THEN RETURN false;
    END;
    IF _cond.op = 'greater_than' THEN RETURN v_num > v_target_num; END IF;
    RETURN v_num < v_target_num;
  END IF;
  RETURN false;
END $$;

CREATE OR REPLACE FUNCTION public.run_automations_for_event(_trigger public.automation_trigger_type, _ctx jsonb)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r RECORD;
  cond RECORD;
  act RECORD;
  v_run_id UUID;
  v_pass BOOLEAN;
  v_step_status public.automation_step_status;
  v_step_err TEXT;
  v_run_failed BOOLEAN;
  v_org UUID;
  v_lead UUID;
  v_project UUID;
  v_conv UUID;
  v_msg TEXT;
  v_title TEXT;
  v_body TEXT;
  v_ntype public.notification_type;
  v_emp UUID;
  v_status TEXT;
  v_pos INTEGER;
BEGIN
  v_org := NULLIF(_ctx->>'organization_id','')::uuid;
  v_lead := NULLIF(_ctx->>'lead_id','')::uuid;
  v_project := NULLIF(_ctx->>'project_id','')::uuid;

  FOR r IN
    SELECT * FROM public.automation_rules
    WHERE is_active = true AND trigger_type = _trigger
      AND (applies_to_flow_pillar IS NULL OR applies_to_flow_pillar::text = _ctx->>'flow_pillar')
      AND (applies_to_relationship_status IS NULL OR applies_to_relationship_status::text = _ctx->>'relationship_status')
    ORDER BY priority ASC, created_at ASC
  LOOP
    BEGIN
      v_pass := true;
      FOR cond IN SELECT * FROM public.automation_conditions WHERE rule_id = r.id ORDER BY position ASC LOOP
        IF NOT public.automation_eval_condition(cond, _ctx) THEN v_pass := false; EXIT; END IF;
      END LOOP;

      IF NOT v_pass THEN
        INSERT INTO public.automation_runs(rule_id, trigger_type, status, context, organization_id, lead_id, project_id, completed_at)
        VALUES (r.id, _trigger, 'skipped', _ctx, v_org, v_lead, v_project, now());
        CONTINUE;
      END IF;

      INSERT INTO public.automation_runs(rule_id, trigger_type, status, context, organization_id, lead_id, project_id)
      VALUES (r.id, _trigger, 'running', _ctx, v_org, v_lead, v_project)
      RETURNING id INTO v_run_id;

      v_run_failed := false;
      v_pos := 0;

      FOR act IN SELECT * FROM public.automation_actions WHERE rule_id = r.id ORDER BY position ASC LOOP
        v_pos := v_pos + 1;
        v_step_status := 'success';
        v_step_err := NULL;
        BEGIN
          IF act.action_type = 'create_notification' THEN
            v_ntype := COALESCE(NULLIF(act.config->>'notification_type','')::public.notification_type, 'new_message'::public.notification_type);
            v_title := COALESCE(act.config->>'title', r.name);
            v_body := act.config->>'body';
            IF (act.config->>'audience') = 'organization' AND v_org IS NOT NULL THEN
              PERFORM public.notify_org_members(v_org, v_ntype, v_title, v_body, '{}'::jsonb, v_lead, NULL, NULL, v_project);
            ELSE
              PERFORM public.notify_admins(v_ntype, v_title, v_body, '{}'::jsonb, v_org, v_lead, NULL, NULL, v_project);
            END IF;
          ELSIF act.action_type = 'create_timeline_event' AND v_org IS NOT NULL THEN
            INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
            VALUES (v_org, NULL, COALESCE(NULLIF(act.config->>'event_type',''),'note_added')::public.timeline_event_type,
                    COALESCE(act.config->>'description', r.name), '{}'::jsonb);
          ELSIF act.action_type = 'create_conversation' AND v_org IS NOT NULL THEN
            INSERT INTO public.conversations(conversation_type, subject, organization_id, created_by)
            VALUES (COALESCE(NULLIF(act.config->>'conversation_type','')::public.conversation_type,'general'::public.conversation_type),
                    COALESCE(act.config->>'subject', r.name), v_org, NULL)
            RETURNING id INTO v_conv;
            PERFORM public.seed_conversation_participants(v_conv, v_org);
          ELSIF act.action_type = 'send_internal_message' AND v_org IS NOT NULL THEN
            SELECT id INTO v_conv FROM public.conversations WHERE organization_id = v_org ORDER BY created_at ASC LIMIT 1;
            IF v_conv IS NULL THEN
              INSERT INTO public.conversations(conversation_type, subject, organization_id)
              VALUES ('general'::public.conversation_type, 'Automation', v_org) RETURNING id INTO v_conv;
              PERFORM public.seed_conversation_participants(v_conv, v_org);
            END IF;
            INSERT INTO public.messages(conversation_id, sender_id, body, internal_only)
            VALUES (v_conv, NULL, COALESCE(act.config->>'body','Automation message'), true);
          ELSIF act.action_type = 'assign_employee' AND v_project IS NOT NULL THEN
            v_emp := NULLIF(act.config->>'user_id','')::uuid;
            IF v_emp IS NOT NULL THEN
              INSERT INTO public.project_employees(project_id, user_id, role_label)
              VALUES (v_project, v_emp, COALESCE(act.config->>'role_label','member'))
              ON CONFLICT DO NOTHING;
            END IF;
          ELSIF act.action_type = 'update_lead_status' AND v_lead IS NOT NULL THEN
            v_status := act.config->>'status';
            IF v_status IS NOT NULL THEN
              EXECUTE format('UPDATE public.leads SET status = %L::public.lead_status WHERE id = %L', v_status, v_lead);
            END IF;
          ELSIF act.action_type = 'update_organization_status' AND v_org IS NOT NULL THEN
            v_status := act.config->>'status';
            IF v_status IS NOT NULL THEN
              EXECUTE format('UPDATE public.organizations SET relationship_status = %L::public.relationship_status WHERE id = %L', v_status, v_org);
            END IF;
          ELSIF act.action_type = 'update_project_status' AND v_project IS NOT NULL THEN
            v_status := act.config->>'status';
            IF v_status IS NOT NULL THEN
              EXECUTE format('UPDATE public.organization_projects SET status = %L::public.project_status WHERE id = %L', v_status, v_project);
            END IF;
          ELSIF act.action_type IN ('create_task_placeholder','send_email_placeholder','webhook_placeholder') THEN
            v_step_status := 'success';
          ELSE
            v_step_status := 'skipped';
          END IF;
        EXCEPTION WHEN OTHERS THEN
          v_step_status := 'failed';
          v_step_err := SQLERRM;
          v_run_failed := true;
        END;

        INSERT INTO public.automation_run_steps(run_id, action_id, action_type, position, status, error_message, completed_at)
        VALUES (v_run_id, act.id, act.action_type, v_pos, v_step_status, v_step_err, now());
      END LOOP;

      UPDATE public.automation_runs
        SET status = CASE WHEN v_run_failed THEN 'partial'::public.automation_run_status ELSE 'success'::public.automation_run_status END,
            completed_at = now()
        WHERE id = v_run_id;
      UPDATE public.automation_rules SET last_run_at = now() WHERE id = r.id;

      IF v_run_failed THEN
        PERFORM public.notify_admins('new_message'::public.notification_type,
          'Automation partially failed: ' || r.name, NULL, jsonb_build_object('run_id', v_run_id), v_org);
      END IF;
    EXCEPTION WHEN OTHERS THEN
      BEGIN
        IF v_run_id IS NULL THEN
          INSERT INTO public.automation_runs(rule_id, trigger_type, status, context, error_message, organization_id, lead_id, project_id, completed_at)
          VALUES (r.id, _trigger, 'failed', _ctx, SQLERRM, v_org, v_lead, v_project, now())
          RETURNING id INTO v_run_id;
        ELSE
          UPDATE public.automation_runs SET status='failed', error_message=SQLERRM, completed_at=now() WHERE id = v_run_id;
        END IF;
        PERFORM public.notify_admins('new_message'::public.notification_type,
          'Automation failed: ' || r.name, SQLERRM, jsonb_build_object('run_id', v_run_id), v_org);
      EXCEPTION WHEN OTHERS THEN NULL;
      END;
    END;
    v_run_id := NULL;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.retry_automation_run(_run_id uuid)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_run public.automation_runs%ROWTYPE;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  SELECT * INTO v_run FROM public.automation_runs WHERE id = _run_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'run not found'; END IF;
  PERFORM public.run_automations_for_event(v_run.trigger_type, v_run.context);
  RETURN _run_id;
END $$;

-- =====================================================================
-- DB TRIGGERS → engine
-- =====================================================================
CREATE OR REPLACE FUNCTION public.t_auto_lead() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    PERFORM public.run_automations_for_event('lead_created', jsonb_build_object('lead_id',NEW.id,'organization_id',NEW.organization_id,'status',NEW.status,'source',NEW.source));
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.run_automations_for_event('lead_status_changed', jsonb_build_object('lead_id',NEW.id,'organization_id',NEW.organization_id,'status',NEW.status,'from',OLD.status));
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW; END $$;
CREATE TRIGGER t_auto_lead_ai AFTER INSERT OR UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION public.t_auto_lead();

CREATE OR REPLACE FUNCTION public.t_auto_org() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    PERFORM public.run_automations_for_event('organization_created', jsonb_build_object('organization_id',NEW.id,'relationship_status',NEW.relationship_status,'flow_pillar',NEW.flow_pillar));
  ELSE
    IF NEW.relationship_status IS DISTINCT FROM OLD.relationship_status THEN
      PERFORM public.run_automations_for_event('relationship_status_changed', jsonb_build_object('organization_id',NEW.id,'relationship_status',NEW.relationship_status,'from',OLD.relationship_status));
    END IF;
    IF NEW.flow_pillar IS DISTINCT FROM OLD.flow_pillar THEN
      PERFORM public.run_automations_for_event('flow_pillar_changed', jsonb_build_object('organization_id',NEW.id,'flow_pillar',NEW.flow_pillar,'from',OLD.flow_pillar));
    END IF;
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW; END $$;
CREATE TRIGGER t_auto_org_ai AFTER INSERT OR UPDATE ON public.organizations FOR EACH ROW EXECUTE FUNCTION public.t_auto_org();

CREATE OR REPLACE FUNCTION public.t_auto_discovery() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF TG_OP='UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status='scheduled' THEN
      PERFORM public.run_automations_for_event('discovery_scheduled', jsonb_build_object('organization_id',NEW.organization_id,'discovery_id',NEW.id));
    ELSIF NEW.status='completed' THEN
      PERFORM public.run_automations_for_event('discovery_completed', jsonb_build_object('organization_id',NEW.organization_id,'discovery_id',NEW.id));
    END IF;
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW; END $$;
CREATE TRIGGER t_auto_discovery_au AFTER UPDATE ON public.discoveries FOR EACH ROW EXECUTE FUNCTION public.t_auto_discovery();

CREATE OR REPLACE FUNCTION public.t_auto_roadmap() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  PERFORM public.run_automations_for_event('roadmap_created', jsonb_build_object('organization_id',NEW.organization_id,'roadmap_id',NEW.id));
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW; END $$;
CREATE TRIGGER t_auto_roadmap_ai AFTER INSERT ON public.roadmaps FOR EACH ROW EXECUTE FUNCTION public.t_auto_roadmap();

CREATE OR REPLACE FUNCTION public.t_auto_recommendation() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NEW.status='approved' AND OLD.status IS DISTINCT FROM 'approved' THEN
    PERFORM public.run_automations_for_event('recommendation_approved', jsonb_build_object('organization_id',NEW.organization_id,'recommendation_id',NEW.id));
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW; END $$;
CREATE TRIGGER t_auto_recommendation_au AFTER UPDATE ON public.recommendations FOR EACH ROW EXECUTE FUNCTION public.t_auto_recommendation();

CREATE OR REPLACE FUNCTION public.t_auto_pricing_req() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    PERFORM public.run_automations_for_event('pricing_request_created', jsonb_build_object('organization_id',NEW.organization_id,'pricing_request_id',NEW.id));
  ELSIF NEW.status='approved' AND OLD.status IS DISTINCT FROM 'approved' THEN
    PERFORM public.run_automations_for_event('pricing_request_approved', jsonb_build_object('organization_id',NEW.organization_id,'pricing_request_id',NEW.id));
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW; END $$;
CREATE TRIGGER t_auto_pricing_req_ai AFTER INSERT OR UPDATE ON public.pricing_requests FOR EACH ROW EXECUTE FUNCTION public.t_auto_pricing_req();

CREATE OR REPLACE FUNCTION public.t_auto_project() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    PERFORM public.run_automations_for_event('project_created', jsonb_build_object('organization_id',NEW.organization_id,'project_id',NEW.id,'status',NEW.status));
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.run_automations_for_event('project_status_changed', jsonb_build_object('organization_id',NEW.organization_id,'project_id',NEW.id,'status',NEW.status,'from',OLD.status));
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW; END $$;
CREATE TRIGGER t_auto_project_ai AFTER INSERT OR UPDATE ON public.organization_projects FOR EACH ROW EXECUTE FUNCTION public.t_auto_project();

CREATE OR REPLACE FUNCTION public.t_auto_milestone() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_org UUID;
BEGIN
  IF NEW.status='completed' AND OLD.status IS DISTINCT FROM 'completed' THEN
    SELECT organization_id INTO v_org FROM public.organization_projects WHERE id=NEW.project_id;
    PERFORM public.run_automations_for_event('milestone_completed', jsonb_build_object('organization_id',v_org,'project_id',NEW.project_id,'milestone_id',NEW.id));
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW; END $$;
CREATE TRIGGER t_auto_milestone_au AFTER UPDATE ON public.project_milestones FOR EACH ROW EXECUTE FUNCTION public.t_auto_milestone();

CREATE OR REPLACE FUNCTION public.t_auto_doc() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  PERFORM public.run_automations_for_event('document_uploaded', jsonb_build_object('organization_id',NEW.organization_id,'project_id',NEW.project_id,'document_id',NEW.id));
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW; END $$;
CREATE TRIGGER t_auto_doc_ai AFTER INSERT ON public.project_documents FOR EACH ROW EXECUTE FUNCTION public.t_auto_doc();

CREATE OR REPLACE FUNCTION public.t_auto_agreement() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status='sent' THEN
      PERFORM public.run_automations_for_event('agreement_sent', jsonb_build_object('organization_id',NEW.organization_id,'agreement_id',NEW.id));
    ELSIF NEW.status='accepted' THEN
      PERFORM public.run_automations_for_event('agreement_accepted', jsonb_build_object('organization_id',NEW.organization_id,'agreement_id',NEW.id));
    END IF;
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW; END $$;
CREATE TRIGGER t_auto_agreement_au AFTER UPDATE ON public.agreements FOR EACH ROW EXECUTE FUNCTION public.t_auto_agreement();

CREATE OR REPLACE FUNCTION public.t_auto_invoice() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status='sent' THEN
      PERFORM public.run_automations_for_event('invoice_sent', jsonb_build_object('organization_id',NEW.organization_id,'invoice_id',NEW.id));
    ELSIF NEW.status='paid' THEN
      PERFORM public.run_automations_for_event('invoice_paid', jsonb_build_object('organization_id',NEW.organization_id,'invoice_id',NEW.id));
    END IF;
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW; END $$;
CREATE TRIGGER t_auto_invoice_au AFTER UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.t_auto_invoice();

CREATE OR REPLACE FUNCTION public.t_auto_message() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_org UUID;
BEGIN
  SELECT organization_id INTO v_org FROM public.conversations WHERE id=NEW.conversation_id;
  PERFORM public.run_automations_for_event('message_created', jsonb_build_object('organization_id',v_org,'conversation_id',NEW.conversation_id,'message_id',NEW.id,'internal_only',NEW.internal_only));
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW; END $$;
CREATE TRIGGER t_auto_message_ai AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.t_auto_message();

-- =====================================================================
-- SEED RULES
-- =====================================================================
DO $seed$
DECLARE v_id UUID;
BEGIN
  INSERT INTO public.automation_rules(name, description, trigger_type, priority) VALUES
    ('New lead → notify admin','Notify admins when a new lead is captured.','lead_created',10) RETURNING id INTO v_id;
  INSERT INTO public.automation_actions(rule_id, action_type, position, config) VALUES
    (v_id,'create_notification',1,jsonb_build_object('audience','admin','notification_type','new_lead','title','New lead captured'));

  INSERT INTO public.automation_rules(name, description, trigger_type, priority) VALUES
    ('Lead converted → org conversation','Open an organization conversation when a lead converts.','lead_status_changed',20) RETURNING id INTO v_id;
  INSERT INTO public.automation_conditions(rule_id, field_path, op, value, position) VALUES
    (v_id,'status','equals',to_jsonb('converted'::text),1);
  INSERT INTO public.automation_actions(rule_id, action_type, position, config) VALUES
    (v_id,'create_conversation',1,jsonb_build_object('conversation_type','organization','subject','Welcome'));

  INSERT INTO public.automation_rules(name, description, trigger_type, priority) VALUES
    ('Discovery scheduled → notify org','Notify the organization when discovery is scheduled.','discovery_scheduled',20) RETURNING id INTO v_id;
  INSERT INTO public.automation_actions(rule_id, action_type, position, config) VALUES
    (v_id,'create_notification',1,jsonb_build_object('audience','organization','notification_type','discovery_scheduled','title','Discovery scheduled'));

  INSERT INTO public.automation_rules(name, description, trigger_type, priority) VALUES
    ('Discovery completed → roadmap reminder','Remind admins to build the roadmap after discovery.','discovery_completed',20) RETURNING id INTO v_id;
  INSERT INTO public.automation_actions(rule_id, action_type, position, config) VALUES
    (v_id,'create_notification',1,jsonb_build_object('audience','admin','notification_type','discovery_completed','title','Build roadmap','body','Discovery is complete — build the roadmap.'));

  INSERT INTO public.automation_rules(name, description, trigger_type, priority) VALUES
    ('Agreement sent → notify org','Notify the organization when an agreement is sent.','agreement_sent',20) RETURNING id INTO v_id;
  INSERT INTO public.automation_actions(rule_id, action_type, position, config) VALUES
    (v_id,'create_notification',1,jsonb_build_object('audience','organization','notification_type','agreement_sent','title','Agreement ready to review'));

  INSERT INTO public.automation_rules(name, description, trigger_type, priority) VALUES
    ('Agreement accepted → notify admin','Notify admins when an agreement is accepted.','agreement_accepted',20) RETURNING id INTO v_id;
  INSERT INTO public.automation_actions(rule_id, action_type, position, config) VALUES
    (v_id,'create_notification',1,jsonb_build_object('audience','admin','notification_type','agreement_accepted','title','Agreement accepted'));

  INSERT INTO public.automation_rules(name, description, trigger_type, priority) VALUES
    ('Invoice paid → notify admin','Notify admins when an invoice is paid.','invoice_paid',20) RETURNING id INTO v_id;
  INSERT INTO public.automation_actions(rule_id, action_type, position, config) VALUES
    (v_id,'create_notification',1,jsonb_build_object('audience','admin','notification_type','invoice_paid','title','Invoice paid'));

  INSERT INTO public.automation_rules(name, description, trigger_type, priority) VALUES
    ('Project created → notify org','Notify the organization when a new project is created.','project_created',20) RETURNING id INTO v_id;
  INSERT INTO public.automation_actions(rule_id, action_type, position, config) VALUES
    (v_id,'create_notification',1,jsonb_build_object('audience','organization','notification_type','project_created','title','New project started'));

  INSERT INTO public.automation_rules(name, description, trigger_type, priority) VALUES
    ('Milestone completed → notify org','Notify the organization when a milestone is completed.','milestone_completed',20) RETURNING id INTO v_id;
  INSERT INTO public.automation_actions(rule_id, action_type, position, config) VALUES
    (v_id,'create_notification',1,jsonb_build_object('audience','organization','notification_type','milestone_completed','title','Milestone completed'));

  INSERT INTO public.automation_rules(name, description, trigger_type, priority) VALUES
    ('Document uploaded → notify org','Notify the organization when a document is uploaded.','document_uploaded',20) RETURNING id INTO v_id;
  INSERT INTO public.automation_actions(rule_id, action_type, position, config) VALUES
    (v_id,'create_notification',1,jsonb_build_object('audience','organization','notification_type','document_uploaded','title','New document available'));
END $seed$;
