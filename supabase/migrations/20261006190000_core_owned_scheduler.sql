-- The Core worker now owns only these two non-email scheduled workflows.
-- Leave signal/lead follow-up cron entries alone; email remains parked.
DO $$
DECLARE
  scheduled_job record;
BEGIN
  -- Hosted projects may not have pg_cron installed. Do not require it here.
  IF to_regclass('cron.job') IS NULL
     OR to_regprocedure('cron.unschedule(bigint)') IS NULL THEN
    RETURN;
  END IF;

  FOR scheduled_job IN EXECUTE $query$
    SELECT jobid
      FROM cron.job
     WHERE command ILIKE '%/api/public/hooks/prospect-autopilot%'
        OR command ILIKE '%/api/public/hooks/demand-alerts%'
  $query$
  LOOP
    EXECUTE 'SELECT cron.unschedule($1)' USING scheduled_job.jobid;
  END LOOP;
END;
$$;
