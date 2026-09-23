#!/usr/bin/env bash
# Recoverable export of the current hosted Apex backend.
#
# Run this BEFORE any cutover step, and keep the output somewhere off the
# hosting provider. It produces a restorable dump plus a plain-text inventory,
# so a restore can be checked rather than hoped for.
#
#   HOSTED_DATABASE_URL="postgresql://..." ./scripts/export-hosted-backup.sh
#
# Requires: pg_dump / psql (PostgreSQL 16+ client).

set -euo pipefail

: "${HOSTED_DATABASE_URL:?Set HOSTED_DATABASE_URL to the hosted Postgres connection string}"

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="${APEX_BACKUP_DIR:-./backups}/$STAMP"
mkdir -p "$OUT"

echo "==> Writing backup to $OUT"

# 1. Application data and schema, including auth users so logins survive.
echo "==> Dumping roles-free schema + data (public, auth, storage)"
pg_dump "$HOSTED_DATABASE_URL" \
  --no-owner --no-privileges --clean --if-exists \
  --schema=public --schema=auth --schema=storage \
  --file "$OUT/apex-full.sql"

# 2. Data-only dump: lets us reload rows into an already-migrated schema.
echo "==> Dumping data only"
pg_dump "$HOSTED_DATABASE_URL" \
  --no-owner --no-privileges --data-only \
  --schema=public --schema=auth --schema=storage \
  --file "$OUT/apex-data-only.sql"

# 3. Custom-format dump: selective restore with pg_restore.
echo "==> Dumping custom format"
pg_dump "$HOSTED_DATABASE_URL" --no-owner --no-privileges -Fc --file "$OUT/apex.dump"

# 4. Inventory — the ground truth we verify the restore against.
echo "==> Recording inventory"
psql "$HOSTED_DATABASE_URL" -At -o "$OUT/inventory-counts.txt" <<'SQL'
select 'table_count=' || count(*) from information_schema.tables where table_schema='public' and table_type='BASE TABLE';
select 'function_count=' || count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public';
select 'policy_count=' || count(*) from pg_policies where schemaname='public';
select 'trigger_count=' || count(*) from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and not t.tgisinternal;
select 'enum_count=' || count(*) from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' and t.typtype='e';
select 'auth_users=' || count(*) from auth.users;
select 'storage_objects=' || count(*) from storage.objects;
SQL

psql "$HOSTED_DATABASE_URL" -At -o "$OUT/inventory-extensions.txt" \
  -c "select extname || ' ' || extversion from pg_extension order by extname;"
psql "$HOSTED_DATABASE_URL" -At -o "$OUT/inventory-cron.txt" \
  -c "select jobname || ' :: ' || schedule from cron.job order by jobname;" || true
psql "$HOSTED_DATABASE_URL" -At -o "$OUT/inventory-buckets.txt" \
  -c "select id || ' public=' || public from storage.buckets order by id;" || true
psql "$HOSTED_DATABASE_URL" -At -o "$OUT/inventory-row-counts.txt" <<'SQL'
select table_name || '=' || (xpath('/row/c/text()',
       query_to_xml(format('select count(*) as c from public.%I', table_name), false, true, '')))[1]::text
  from information_schema.tables
 where table_schema='public' and table_type='BASE TABLE'
 order by table_name;
SQL

# 5. Prove the dump is loadable before trusting it.
echo "==> Restore rehearsal (into a scratch database, if one is configured)"
if [ -n "${REHEARSAL_DATABASE_URL:-}" ]; then
  psql "$REHEARSAL_DATABASE_URL" -v ON_ERROR_STOP=1 -f "$OUT/apex-full.sql" >"$OUT/rehearsal.log" 2>&1 \
    && echo "    rehearsal restore succeeded" \
    || { echo "    REHEARSAL RESTORE FAILED — see $OUT/rehearsal.log"; exit 1; }
else
  echo "    skipped (set REHEARSAL_DATABASE_URL to rehearse the restore)"
fi

echo
echo "Backup complete: $OUT"
echo "Files that are NOT in this dump and must be exported separately:"
echo "  - object storage contents (see docs/SELF_HOSTING_MIGRATION.md)"
echo "  - secrets / environment variables (never dumped; re-enter them on the new host)"
echo "  - auth provider settings (email templates, OAuth client configuration)"
