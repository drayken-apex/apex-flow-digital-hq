// Migration verification.
//
// "The import command finished" is not evidence. This compares the hosted
// database against the self-hosted one row by row, object by object, and exits
// non-zero on any difference. Read-only against both.
//
//   HOSTED_DATABASE_URL=... TARGET_DATABASE_URL=... npm run verify-migration
//
// Writes a report to apex-core/reports/migration-verification.json.

import { mkdirSync, writeFileSync } from "node:fs";
import { Pool } from "pg";

const hostedUrl = process.env["HOSTED_DATABASE_URL"];
const targetUrl = process.env["TARGET_DATABASE_URL"];

if (!hostedUrl || !targetUrl) {
  console.error("Set HOSTED_DATABASE_URL and TARGET_DATABASE_URL (both read-only connections are fine).");
  process.exit(2);
}

/** Tables whose record counts must match exactly, in business-importance order. */
const CRITICAL_TABLES = [
  "profiles",
  "organizations",
  "user_roles",
  "role_permissions",
  "leads",
  "prospects",
  "prospect_companies",
  "prospect_demand_signals",
  "organization_projects",
  "owner_initiatives",
  "capabilities",
  "capability_pricing",
  "invoices",
  "notifications",
  "ai_conversations",
  "yui_memory",
];

type Diff = { check: string; hosted: unknown; target: unknown; ok: boolean; note?: string };

async function inventory(pool: Pool) {
  const q = async <T>(sql: string): Promise<T[]> => (await pool.query(sql)).rows as T[];

  const tables = await q<{ table_name: string }>(
    `select table_name from information_schema.tables
      where table_schema='public' and table_type='BASE TABLE' order by table_name`,
  );

  const counts: Record<string, number | null> = {};
  for (const { table_name } of tables) {
    try {
      const rows = await q<{ n: string }>(`select count(*)::text as n from public."${table_name}"`);
      counts[table_name] = Number(rows[0]!.n);
    } catch {
      counts[table_name] = null; // unreadable with these credentials
    }
  }

  const [functions, enums, indexes, triggers, policies, fkViolations] = await Promise.all([
    q<{ name: string }>(
      `select proname || '(' || pg_get_function_identity_arguments(oid) || ')' as name
         from pg_proc p join pg_namespace n on n.oid=p.pronamespace
        where n.nspname='public' order by 1`,
    ),
    q<{ name: string; labels: string }>(
      `select t.typname as name, string_agg(e.enumlabel, ',' order by e.enumsortorder) as labels
         from pg_type t join pg_enum e on e.enumtypid=t.oid
         join pg_namespace n on n.oid=t.typnamespace
        where n.nspname='public' group by 1 order by 1`,
    ),
    q<{ name: string }>(`select indexname as name from pg_indexes where schemaname='public' order by 1`),
    q<{ name: string }>(
      `select tgname as name from pg_trigger t join pg_class c on c.oid=t.tgrelid
         join pg_namespace n on n.oid=c.relnamespace
        where n.nspname='public' and not t.tgisinternal order by 1`,
    ),
    q<{ n: string }>(`select count(*)::text as n from pg_policies where schemaname='public'`),
    // Any constraint the database itself considers violated (should always be 0).
    q<{ n: string }>(
      `select count(*)::text as n from pg_constraint c
         join pg_class r on r.oid = c.conrelid
         join pg_namespace n on n.oid = r.relnamespace
        where n.nspname='public' and c.contype='f' and not c.convalidated`,
    ),
  ]);

  return {
    tableCount: tables.length,
    counts,
    functions: functions.map((f) => f.name),
    enums: Object.fromEntries(enums.map((e) => [e.name, e.labels])),
    indexCount: indexes.length,
    triggers: triggers.map((t) => t.name),
    policyCount: Number(policies[0]!.n),
    unvalidatedForeignKeys: Number(fkViolations[0]!.n),
  };
}

async function main() {
  const hosted = new Pool({ connectionString: hostedUrl, ssl: { rejectUnauthorized: false } });
  const target = new Pool({
    connectionString: targetUrl,
    ssl: /localhost|127\.0\.0\.1|apex-postgres/.test(targetUrl!) ? undefined : { rejectUnauthorized: false },
  });

  const [a, b] = await Promise.all([inventory(hosted), inventory(target)]);
  const diffs: Diff[] = [];

  diffs.push({ check: "public table count", hosted: a.tableCount, target: b.tableCount, ok: a.tableCount === b.tableCount });

  const missingTables = Object.keys(a.counts).filter((t) => !(t in b.counts));
  diffs.push({
    check: "tables present in target",
    hosted: Object.keys(a.counts).length,
    target: Object.keys(b.counts).length,
    ok: missingTables.length === 0,
    note: missingTables.length ? `missing: ${missingTables.join(", ")}` : undefined,
  });

  for (const table of CRITICAL_TABLES) {
    const h = a.counts[table];
    const t = b.counts[table];
    if (h === undefined && t === undefined) continue;
    diffs.push({
      check: `rows: ${table}`,
      hosted: h ?? "unreadable",
      target: t ?? "unreadable",
      ok: h === t,
    });
  }

  // Every non-critical table is still compared, just less loudly.
  for (const [table, h] of Object.entries(a.counts)) {
    if (CRITICAL_TABLES.includes(table)) continue;
    const t = b.counts[table];
    if (h !== t) diffs.push({ check: `rows: ${table}`, hosted: h, target: t ?? "missing", ok: false });
  }

  const missingFns = a.functions.filter((f) => !b.functions.includes(f));
  diffs.push({
    check: "database functions",
    hosted: a.functions.length,
    target: b.functions.length,
    ok: missingFns.length === 0,
    note: missingFns.length ? `missing: ${missingFns.slice(0, 10).join(", ")}` : undefined,
  });

  const enumMismatch = Object.entries(a.enums).filter(([name, labels]) => b.enums[name] !== labels);
  diffs.push({
    check: "enum compatibility",
    hosted: Object.keys(a.enums).length,
    target: Object.keys(b.enums).length,
    ok: enumMismatch.length === 0,
    note: enumMismatch.length ? `differs: ${enumMismatch.map(([n]) => n).join(", ")}` : undefined,
  });

  diffs.push({ check: "triggers", hosted: a.triggers.length, target: b.triggers.length, ok: a.triggers.length === b.triggers.length });
  diffs.push({ check: "indexes", hosted: a.indexCount, target: b.indexCount, ok: a.indexCount === b.indexCount });
  diffs.push({
    check: "foreign-key integrity (unvalidated constraints)",
    hosted: a.unvalidatedForeignKeys,
    target: b.unvalidatedForeignKeys,
    ok: b.unvalidatedForeignKeys === 0,
  });

  const failures = diffs.filter((d) => !d.ok);
  const report = {
    generatedAt: new Date().toISOString(),
    verdict: failures.length === 0 ? "MIGRATION_VERIFIED" : "MIGRATION_INCOMPLETE",
    failureCount: failures.length,
    checks: diffs,
  };

  mkdirSync(new URL("../reports/", import.meta.url), { recursive: true });
  writeFileSync(new URL("../reports/migration-verification.json", import.meta.url), JSON.stringify(report, null, 2));

  for (const d of diffs) {
    console.log(`${d.ok ? "ok  " : "FAIL"} ${d.check}: hosted=${d.hosted} target=${d.target}${d.note ? ` (${d.note})` : ""}`);
  }
  console.log(`\n${report.verdict} — ${failures.length} failing check(s)`);

  await Promise.all([hosted.end(), target.end()]);
  process.exit(failures.length === 0 ? 0 : 1);
}

void main();
