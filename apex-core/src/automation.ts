export const AUTOMATION_SCHEDULES = {
  "prospect-autopilot": {
    path: "/api/public/hooks/prospect-autopilot",
    intervalSeconds: 60 * 60,
  },
  "demand-alerts": {
    path: "/api/public/hooks/demand-alerts",
    intervalSeconds: 5 * 60,
  },
} as const;

export type AutomationScheduleKey = keyof typeof AUTOMATION_SCHEDULES;

export function isAutomationScheduleKey(value: unknown): value is AutomationScheduleKey {
  return typeof value === "string" && Object.hasOwn(AUTOMATION_SCHEDULES, value);
}

type DispatchDependencies = {
  featureEnabled: boolean;
  scheduleEnabled: (key: AutomationScheduleKey) => Promise<boolean>;
  baseUrl: string;
  secret?: string;
  fetcher?: typeof fetch;
};

/** Dispatches only fixed, internal hook paths after both fail-closed gates pass. */
export async function dispatchAutomationJob(
  payload: Record<string, unknown>,
  dependencies: DispatchDependencies,
): Promise<Record<string, unknown>> {
  if (!dependencies.featureEnabled) {
    return { status: "skipped", reason: "scheduler-disabled" };
  }

  const key = payload["schedule_key"];
  if (!isAutomationScheduleKey(key)) {
    throw new Error("Automation schedule key is not allowlisted");
  }
  if (!(await dependencies.scheduleEnabled(key))) {
    return { status: "skipped", reason: "schedule-disabled", schedule: key };
  }

  const secret = dependencies.secret ?? "";
  if (secret.length < 32) {
    throw new Error("APEX_SCHEDULER_SECRET must contain at least 32 characters when scheduling is enabled");
  }

  const url = new URL(AUTOMATION_SCHEDULES[key].path, dependencies.baseUrl);
  const response = await (dependencies.fetcher ?? fetch)(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}` },
    signal: AbortSignal.timeout(14 * 60_000),
  });
  let result: Record<string, unknown> = {};
  try {
    const body: unknown = await response.json();
    if (body && typeof body === "object" && !Array.isArray(body)) {
      result = body as Record<string, unknown>;
    }
  } catch {
    // Status is still authoritative for non-JSON error responses.
  }
  if (!response.ok || result["success"] === false || result["error"]) {
    throw new Error(String(result["error"] ?? `Scheduled hook returned HTTP ${response.status}`));
  }
  return { status: "dispatched", schedule: key, result };
}
