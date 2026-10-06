-- Core-owned schedules for non-email hosted workflows.
-- Schedule rows and dispatch jobs are disabled until an owner explicitly opts in.
CREATE TABLE IF NOT EXISTS public.apex_schedules (
  schedule_key text PRIMARY KEY CHECK (schedule_key IN ('prospect-autopilot', 'demand-alerts')),
  interval_seconds integer NOT NULL CHECK (interval_seconds > 0),
  enabled boolean NOT NULL DEFAULT false,
  next_run_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.apex_schedules (schedule_key, interval_seconds, enabled)
VALUES ('prospect-autopilot', 3600, false), ('demand-alerts', 300, false)
ON CONFLICT (schedule_key) DO NOTHING;

-- One SQL statement owns the due-row lock, cadence advance and job insert. If
-- any part fails, Postgres rolls the whole tick back; competing workers skip
-- locked rows and cannot enqueue the same cadence twice.
CREATE OR REPLACE FUNCTION public.enqueue_due_apex_schedules(
  p_enabled boolean,
  p_max_attempts integer DEFAULT 5
)
RETURNS TABLE (schedule_key text, job_id uuid)
LANGUAGE plpgsql
AS $$
DECLARE
  candidate record;
BEGIN
  IF p_enabled IS DISTINCT FROM TRUE THEN
    RETURN;
  END IF;

  FOR candidate IN
    SELECT s.schedule_key, s.interval_seconds
      FROM public.apex_schedules AS s
     WHERE s.enabled = true AND s.next_run_at <= clock_timestamp()
     ORDER BY s.next_run_at, s.schedule_key
     FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE public.apex_schedules AS s
       SET next_run_at = clock_timestamp() + make_interval(secs => candidate.interval_seconds),
           updated_at = clock_timestamp()
     WHERE s.schedule_key = candidate.schedule_key;

    INSERT INTO public.apex_jobs (kind, payload, run_at, max_attempts)
    VALUES (
      'automation.dispatch',
      jsonb_build_object('schedule_key', candidate.schedule_key),
      clock_timestamp(),
      greatest(coalesce(p_max_attempts, 5), 1)
    )
    RETURNING id INTO job_id;

    schedule_key := candidate.schedule_key;
    RETURN NEXT;
  END LOOP;
END;
$$;
