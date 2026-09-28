ALTER TABLE public.job_leases ADD COLUMN IF NOT EXISTS lease_token uuid;

CREATE OR REPLACE FUNCTION public.claim_owned_job(_job text, _seconds integer)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE claimed uuid;
BEGIN
  INSERT INTO public.job_leases (job_name, locked_until, lease_token)
  VALUES (_job, now() + make_interval(secs => least(greatest(_seconds, 30), 900)), gen_random_uuid())
  ON CONFLICT (job_name) DO UPDATE
    SET locked_until = excluded.locked_until, lease_token = excluded.lease_token, updated_at = now()
    WHERE job_leases.locked_until <= now() AND NOT job_leases.paused
  RETURNING lease_token INTO claimed;
  RETURN claimed;
END $$;

CREATE OR REPLACE FUNCTION public.renew_owned_job(_job text, _token uuid, _seconds integer)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  WITH renewed AS (
    UPDATE job_leases SET locked_until = now() + make_interval(secs => least(greatest(_seconds, 30), 900)), updated_at = now()
    WHERE job_name = _job AND lease_token = _token AND locked_until > now() AND NOT paused RETURNING 1
  ) SELECT EXISTS(SELECT 1 FROM renewed);
$$;

CREATE OR REPLACE FUNCTION public.release_owned_job(_job text, _token uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE job_leases SET locked_until = now(), lease_token = null, updated_at = now()
  WHERE job_name = _job AND lease_token = _token;
$$;
REVOKE ALL ON FUNCTION public.claim_owned_job(text,integer), public.renew_owned_job(text,uuid,integer), public.release_owned_job(text,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_owned_job(text,integer), public.renew_owned_job(text,uuid,integer), public.release_owned_job(text,uuid) TO service_role;
