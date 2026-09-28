/** Keep long Autopilot runs exclusive, and never release another run's lease. */
export async function withOwnedJobLease<T>(admin: any, job: string, run: (assertActive: () => void) => Promise<T>): Promise<T | null> {
  const { data: token, error } = await admin.rpc("claim_owned_job", { _job: job, _seconds: 180 });
  if (error) throw new Error(`Could not claim ${job}: ${error.message}`);
  if (!token) return null;
  let active = true;
  let lastRenewed = Date.now();
  let renewing = false;
  const heartbeat = setInterval(async () => {
    if (renewing || !active) return;
    renewing = true;
    try {
      const { data, error } = await admin.rpc("renew_owned_job", { _job: job, _token: token, _seconds: 180 });
      if (error || !data) active = false;
      else lastRenewed = Date.now();
    } catch { active = false; }
    finally { renewing = false; }
  }, 30_000);
  try {
    return await run(() => { if (!active || Date.now() - lastRenewed > 150_000) throw new Error("Autopilot lost its lease; this run stopped before queueing further work"); });
  } finally {
    active = false;
    clearInterval(heartbeat);
    const { error } = await admin.rpc("release_owned_job", { _job: job, _token: token });
    if (error) console.error("Job lease release failed; it will expire", { job });
  }
}
