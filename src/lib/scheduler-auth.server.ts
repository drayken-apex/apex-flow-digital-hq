import { timingSafeEqual } from "node:crypto";

/** Public Supabase keys are not credentials for privileged scheduled work. */
export function authorizeScheduler(request: Request): boolean {
  const expected = process.env.APEX_SCHEDULER_SECRET ?? "";
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (expected.length < 32 || provided.length > 1024) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  return a.length === b.length && timingSafeEqual(a, b);
}
