#!/usr/bin/env bash
# Destructive operations are limited to a disposable CI database by exact URL.
# Never use this script with Neon, Render or another real environment.
set -euo pipefail

expected="postgresql://biblioteca_ci:ci_only_not_production@localhost:5432/biblioteca_ci"
restore_url="postgresql://biblioteca_ci:ci_only_not_production@localhost:5432/biblioteca_restore_ci"
if [[ "$TEST_DATABASE_URL" != "$expected" ]]; then
  echo "::error::Restore smoke test refuses non-CI database URL" >&2
  exit 2
fi

# Pin the client major version to the disposable PostgreSQL 16 server.
# Newer pg_dump versions can generate unsupported session configuration.
export PATH="/usr/lib/postgresql/16/bin:$PATH"
if [[ "$(pg_dump --version 2>/dev/null)" != *" 16."* ]]; then
  echo "::error::PostgreSQL 16 client tools are required" >&2
  exit 2
fi

for command in pg_dump pg_restore psql createdb; do
  if ! command -v "$command" >/dev/null 2>&1; then
    echo "::error::Required PostgreSQL client tool missing: $command" >&2
    exit 2
  fi
done

export PGPASSWORD="ci_only_not_production"
temp_dir="$(mktemp -d)"
trap 'rm -rf "$temp_dir"' EXIT

# Tests have already populated the test database with synthetic fixtures.
pg_dump --format=custom --no-owner --no-acl \
  --dbname="$expected" --file="$temp_dir/biblioteca-ci.dump"
test -s "$temp_dir/biblioteca-ci.dump"

# This database name is uniquely used by the disposable CI workflow.
createdb --host=localhost --port=5432 --username=biblioteca_ci biblioteca_restore_ci
pg_restore --exit-on-error --no-owner --no-acl \
  --dbname="$restore_url" "$temp_dir/biblioteca-ci.dump"

for table in app_users content_records audit_events; do
  source_rows="$(psql "$expected" -Atqc "SELECT count(*) FROM public.$table")"
  restored_rows="$(psql "$restore_url" -Atqc "SELECT count(*) FROM public.$table")"
  if [[ "$source_rows" != "$restored_rows" ]]; then
    echo "::error::Restored fixture count differs for $table" >&2
    exit 1
  fi
  echo "OK: synthetic table $table matches ($restored_rows rows)"
done
echo "OK: disposable PostgreSQL 16 dump and restore passed (no production data)."
