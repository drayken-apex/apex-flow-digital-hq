-- Disable only cron jobs that invoke this app's public scheduled-work hooks.
-- Manual, owner-authenticated operations are not affected by this migration.
-- The route authorization gate is also opt-in (APEX_SCHEDULED_JOBS_ENABLED=true)
-- so an old/externally managed scheduler cannot run work by default.
DO $$
DECLARE
  scheduled_job RECORD;
BEGIN
  IF to_regclass('cron.job') IS NULL THEN
    RAISE NOTICE 'pg_cron is not installed; no hosted app schedules were removed';
    RETURN;
  END IF;

  FOR scheduled_job IN EXECUTE $jobs$
    SELECT jobid
      FROM cron.job
     WHERE command LIKE '%/api/public/hooks/prospect-autopilot%'
        OR command LIKE '%/api/public/hooks/demand-alerts%'
        OR command LIKE '%/api/public/hooks/prospect-signal-followups%'
        OR command LIKE '%/api/public/hooks/lead-followup%'
  $jobs$
  LOOP
    EXECUTE 'SELECT cron.unschedule($1)' USING scheduled_job.jobid;
  END LOOP;
END;
$$;
