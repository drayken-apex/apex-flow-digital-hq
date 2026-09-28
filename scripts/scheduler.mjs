// Persistent scheduler for the web workflows. Run one replica on the owned host.
// Business workflows keep their own database locks; state survives restarts.
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import path from "node:path";

export const schedules = [
  { name: "prospect-autopilot", every: 60 * 60_000 },
  { name: "prospect-signal-followups", every: 5 * 60_000 },
  { name: "demand-alerts", every: 5 * 60_000 },
  { name: "lead-followup", every: 24 * 60 * 60_000 },
];

async function main() {
  const secret = process.env.APEX_SCHEDULER_SECRET || "";
  if (secret.length < 32) throw new Error("APEX_SCHEDULER_SECRET must contain at least 32 characters");
  const base = process.env.APEX_WEB_INTERNAL_URL || "http://apex-frontend:3000";
  const file = process.env.APEX_SCHEDULER_STATE || "/state/scheduler.json";
  await mkdir(path.dirname(file), { recursive: true });
  let state = {};
  try { state = JSON.parse(await readFile(file, "utf8")); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
  let stopping = false;
  process.on("SIGTERM", () => { stopping = true; });
  process.on("SIGINT", () => { stopping = true; });
  while (!stopping) {
    for (const task of schedules) {
      if (stopping || Date.now() < (state[task.name]?.next ?? 0)) continue;
      try {
        const response = await fetch(`${base}/api/public/hooks/${task.name}`, {
          method: "POST", headers: { Authorization: `Bearer ${secret}` },
          signal: AbortSignal.timeout(14 * 60_000),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result = await response.json();
        if (result.success === false || result.error || (result.ran && result.reason)) throw new Error(result.error || result.reason || "Workflow failed");
        state[task.name] = { next: Date.now() + task.every, finished: new Date().toISOString(), result };
        console.log(JSON.stringify({ task: task.name, status: result.note ? "degraded" : "completed", result }));
      } catch (error) {
        state[task.name] = { next: Date.now() + 60_000, failed: new Date().toISOString(), error: error.message };
        console.error(JSON.stringify({ task: task.name, status: "failed", error: error.message }));
      }
      await writeFile(`${file}.tmp`, JSON.stringify(state));
      await rename(`${file}.tmp`, file);
    }
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1"))) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
