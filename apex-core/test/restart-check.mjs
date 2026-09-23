// Runs in a FRESH process with a new connection pool: proves queue state and
// Yui memory survive a full service restart rather than living in process RAM.
//
//   DATABASE_URL=... APEX_DB_SSL=disable node --import tsx test/restart-check.mjs

const { query } = await import("../src/db.ts");
const { recall } = await import("../src/yui/runtime.ts");

const memories = await recall({ limit: 100 });
const jobs = await query(`select status, count(*)::text as n from public.apex_jobs group by status order by 1`);

console.log(`memories surviving restart: ${memories.length}`);
console.log(`jobs surviving restart: ${jobs.map((j) => `${j.status}=${j.n}`).join(" ") || "none"}`);
console.log(`sample memory subject: ${memories[0]?.subject ?? "(none)"}`);

process.exit(memories.length > 0 && jobs.length > 0 ? 0 : 1);
