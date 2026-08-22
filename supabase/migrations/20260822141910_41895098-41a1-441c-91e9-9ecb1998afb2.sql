-- Demand signal workflow engine -------------------------------------------------

CREATE TABLE public.prospect_signal_workflows (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  trigger_status text not null,
  service text,
  enabled boolean not null default true,
  pipeline_status text,
  task_title text,
  task_details text,
  task_due_days integer not null default 1,
  email_enabled boolean not null default false,
  email_subject text,
  email_body text,
  email_delay_hours integer not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

CREATE INDEX prospect_signal_workflows_trigger_idx
  ON public.prospect_signal_workflows(trigger_status, enabled);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.prospect_signal_workflows TO authenticated;
GRANT ALL ON public.prospect_signal_workflows TO service_role;
ALTER TABLE public.prospect_signal_workflows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages signal workflows"
ON public.prospect_signal_workflows FOR ALL TO authenticated
USING (public.is_platform_owner(auth.uid()))
WITH CHECK (public.is_platform_owner(auth.uid()));
CREATE TRIGGER prospect_signal_workflows_updated BEFORE UPDATE
ON public.prospect_signal_workflows
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.prospect_signal_tasks (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.prospect_companies(id) on delete cascade,
  signal_id uuid references public.prospect_demand_signals(id) on delete cascade,
  workflow_id uuid references public.prospect_signal_workflows(id) on delete set null,
  trigger_status text,
  title text not null,
  details text,
  due_at timestamptz,
  status text not null default 'open',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

CREATE UNIQUE INDEX prospect_signal_tasks_dedupe_idx
  ON public.prospect_signal_tasks(signal_id, workflow_id, trigger_status)
  WHERE signal_id IS NOT NULL AND workflow_id IS NOT NULL;
CREATE INDEX prospect_signal_tasks_open_idx ON public.prospect_signal_tasks(status, due_at);
CREATE INDEX prospect_signal_tasks_prospect_idx ON public.prospect_signal_tasks(prospect_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.prospect_signal_tasks TO authenticated;
GRANT ALL ON public.prospect_signal_tasks TO service_role;
ALTER TABLE public.prospect_signal_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages signal tasks"
ON public.prospect_signal_tasks FOR ALL TO authenticated
USING (public.is_platform_owner(auth.uid()))
WITH CHECK (public.is_platform_owner(auth.uid()));
CREATE TRIGGER prospect_signal_tasks_updated BEFORE UPDATE ON public.prospect_signal_tasks
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.prospect_signal_emails (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.prospect_companies(id) on delete cascade,
  signal_id uuid references public.prospect_demand_signals(id) on delete cascade,
  workflow_id uuid references public.prospect_signal_workflows(id) on delete set null,
  trigger_status text,
  to_email text not null,
  subject text not null,
  body text not null,
  send_after timestamptz not null default now(),
  status text not null default 'pending',
  attempts integer not null default 0,
  error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

CREATE UNIQUE INDEX prospect_signal_emails_dedupe_idx
  ON public.prospect_signal_emails(signal_id, workflow_id, trigger_status)
  WHERE signal_id IS NOT NULL AND workflow_id IS NOT NULL;
CREATE INDEX prospect_signal_emails_queue_idx
  ON public.prospect_signal_emails(status, send_after);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.prospect_signal_emails TO authenticated;
GRANT ALL ON public.prospect_signal_emails TO service_role;
ALTER TABLE public.prospect_signal_emails ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages signal emails"
ON public.prospect_signal_emails FOR ALL TO authenticated
USING (public.is_platform_owner(auth.uid()))
WITH CHECK (public.is_platform_owner(auth.uid()));
CREATE TRIGGER prospect_signal_emails_updated BEFORE UPDATE ON public.prospect_signal_emails
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.prospect_workflow_runs (
  id uuid primary key default gen_random_uuid(),
  workflow_id uuid references public.prospect_signal_workflows(id) on delete set null,
  signal_id uuid references public.prospect_demand_signals(id) on delete cascade,
  prospect_id uuid references public.prospect_companies(id) on delete cascade,
  trigger_status text not null,
  actions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

CREATE INDEX prospect_workflow_runs_recent_idx ON public.prospect_workflow_runs(created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.prospect_workflow_runs TO authenticated;
GRANT ALL ON public.prospect_workflow_runs TO service_role;
ALTER TABLE public.prospect_workflow_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads workflow runs"
ON public.prospect_workflow_runs FOR ALL TO authenticated
USING (public.is_platform_owner(auth.uid()))
WITH CHECK (public.is_platform_owner(auth.uid()));

-- Single-flight lease for the queue worker
CREATE TABLE public.job_leases (
  job_name text primary key,
  locked_until timestamptz not null,
  paused boolean not null default false,
  pause_reason text,
  updated_at timestamptz not null default now()
);

GRANT SELECT ON public.job_leases TO authenticated;
GRANT ALL ON public.job_leases TO service_role;
ALTER TABLE public.job_leases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads job leases"
ON public.job_leases FOR SELECT TO authenticated
USING (public.is_platform_owner(auth.uid()));

CREATE OR REPLACE FUNCTION public.acquire_job_lease(_job text, _seconds integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _paused boolean;
BEGIN
  INSERT INTO public.job_leases (job_name, locked_until)
  VALUES (_job, now() + make_interval(secs => _seconds))
  ON CONFLICT (job_name) DO UPDATE
    SET locked_until = now() + make_interval(secs => _seconds),
        updated_at = now()
    WHERE public.job_leases.locked_until < now()
      AND public.job_leases.paused = false
  RETURNING paused INTO _paused;

  IF _paused IS NULL THEN
    RETURN false;
  END IF;
  RETURN NOT _paused;
END;
$$;

REVOKE ALL ON FUNCTION public.acquire_job_lease(text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.acquire_job_lease(text, integer) TO service_role;

-- Router: turns a signal status change into pipeline moves, tasks and emails.
CREATE OR REPLACE FUNCTION public.route_prospect_demand_signal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  wf record;
  p record;
  _actions jsonb;
  _title text;
  _subject text;
  _body text;
  _contact text;
  _service_label text;
BEGIN
  IF NEW.status NOT IN ('open','pitched','won','lost') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.status = OLD.status THEN
    RETURN NEW;
  END IF;

  SELECT * INTO p FROM public.prospect_companies WHERE id = NEW.prospect_id;
  IF p IS NULL THEN
    RETURN NEW;
  END IF;

  _contact := coalesce(nullif(trim(coalesce(p.owner_name, p.contact_name, '')), ''), 'there');
  _service_label := replace(NEW.service, '_', ' ');

  FOR wf IN
    SELECT * FROM public.prospect_signal_workflows
    WHERE enabled = true
      AND trigger_status = NEW.status
      AND (service IS NULL OR service = NEW.service)
    ORDER BY sort_order, created_at
  LOOP
    _actions := '[]'::jsonb;

    IF wf.pipeline_status IS NOT NULL AND wf.pipeline_status <> '' AND p.status <> wf.pipeline_status THEN
      UPDATE public.prospect_companies
        SET status = wf.pipeline_status, updated_at = now()
        WHERE id = p.id;
      _actions := _actions || jsonb_build_object('type','pipeline','to',wf.pipeline_status);
    END IF;

    IF wf.task_title IS NOT NULL AND wf.task_title <> '' THEN
      _title := replace(replace(wf.task_title, '{{company}}', p.name), '{{service}}', _service_label);
      INSERT INTO public.prospect_signal_tasks
        (prospect_id, signal_id, workflow_id, trigger_status, title, details, due_at)
      VALUES (
        p.id, NEW.id, wf.id, NEW.status, _title,
        replace(replace(coalesce(wf.task_details,''), '{{company}}', p.name), '{{service}}', _service_label),
        now() + make_interval(days => greatest(wf.task_due_days, 0))
      )
      ON CONFLICT DO NOTHING;
      _actions := _actions || jsonb_build_object('type','task','title',_title);
    END IF;

    IF wf.email_enabled
       AND coalesce(wf.email_subject,'') <> ''
       AND coalesce(wf.email_body,'') <> ''
       AND coalesce(nullif(trim(coalesce(p.contact_email, p.owner_email, '')), ''), '') <> '' THEN
      _subject := replace(replace(wf.email_subject, '{{company}}', p.name), '{{service}}', _service_label);
      _body := replace(replace(replace(wf.email_body, '{{company}}', p.name), '{{service}}', _service_label), '{{contact}}', _contact);
      INSERT INTO public.prospect_signal_emails
        (prospect_id, signal_id, workflow_id, trigger_status, to_email, subject, body, send_after)
      VALUES (
        p.id, NEW.id, wf.id, NEW.status,
        coalesce(nullif(trim(coalesce(p.contact_email,'')),''), trim(p.owner_email)),
        _subject, _body,
        now() + make_interval(hours => greatest(wf.email_delay_hours, 0))
      )
      ON CONFLICT DO NOTHING;
      _actions := _actions || jsonb_build_object('type','email','subject',_subject);
    END IF;

    IF jsonb_array_length(_actions) > 0 THEN
      INSERT INTO public.prospect_workflow_runs
        (workflow_id, signal_id, prospect_id, trigger_status, actions)
      VALUES (wf.id, NEW.id, p.id, NEW.status, _actions);
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

CREATE TRIGGER prospect_demand_signal_router
AFTER INSERT OR UPDATE OF status ON public.prospect_demand_signals
FOR EACH ROW EXECUTE FUNCTION public.route_prospect_demand_signal();

-- Default workflows -----------------------------------------------------------
INSERT INTO public.prospect_signal_workflows
  (name, trigger_status, service, pipeline_status, task_title, task_details, task_due_days,
   email_enabled, email_subject, email_body, email_delay_hours, sort_order)
VALUES
  ('Open request → queue outreach', 'open', NULL, 'queued',
   'Call {{company}} about {{service}}',
   'They have an open request for {{service}}. Confirm scope, decision maker and timeline, then send pricing.',
   1, true,
   '{{company}} — help with {{service}}',
   E'Hi {{contact}},\n\nI saw {{company}} is looking at {{service}}. That is exactly the kind of work we take over at Apex Flow Solutions — we set it up, connect it to what you already use, and keep it running.\n\nWould a short call this week work to see if we are a fit?\n\n— Drayken\nApex Flow Solutions',
   0, 10),
  ('Pitched → follow up in 3 days', 'pitched', NULL, 'contacted',
   'Follow up with {{company}} on the {{service}} pitch',
   'Check whether they reviewed the proposal for {{service}} and answer open questions.',
   3, true,
   'Following up on {{service}} for {{company}}',
   E'Hi {{contact}},\n\nJust circling back on the {{service}} plan we put together for {{company}}. Happy to walk through the numbers or adjust the scope.\n\nWhat would you like to see next?\n\n— Drayken\nApex Flow Solutions',
   72, 20),
  ('Won → start onboarding', 'won', NULL, 'won',
   'Kick off onboarding for {{company}} ({{service}})',
   'Create the organization record, book the kickoff call and open the first project milestone.',
   1, true,
   'Welcome aboard, {{company}}',
   E'Hi {{contact}},\n\nGreat news — we are moving forward on {{service}} for {{company}}. I will send the kickoff details shortly so we can get the first pieces live quickly.\n\n— Drayken\nApex Flow Solutions',
   0, 30),
  ('Lost → log reason and re-check later', 'lost', NULL, NULL,
   'Log why {{company}} went elsewhere on {{service}}',
   'Record the winning vendor and price, then set a reminder to re-check in 90 days.',
   2, false, NULL, NULL, 0, 40);
