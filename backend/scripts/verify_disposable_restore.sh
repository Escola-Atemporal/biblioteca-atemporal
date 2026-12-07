#!/usr/bin/env bash
# Never use this smoke test with Neon or any non-disposable database.
# All PostgreSQL tools are executed inside the verified Postgres 16 CI container.
set -euo pipefail

expected="postgresql://biblioteca_ci:ci_only_not_production@localhost:5432/biblioteca_ci"
if [[ "$TEST_DATABASE_URL" != "$expected" ]]; then
  echo "::error::Restore smoke test refuses non-CI database URL" >&2
  exit 2
fi

if [[ -z "$CI_POSTGRES_CONTAINER" ]] || ! command -v docker >/dev/null 2>&1; then
  echo "::error::Disposable PostgreSQL service container is required" >&2
  exit 2
fi
image="$(docker inspect --format '{{.Config.Image}}' "$CI_POSTGRES_CONTAINER")"
if [[ "$image" != "postgres:16" ]]; then
  echo "::error::Restore test requires PostgreSQL 16 disposable service container" >&2
  exit 2
fi

export PGPASSWORD="ci_only_not_production"
temp_dir="$(mktemp -d)"
trap 'rm -rf "$temp_dir"' EXIT

# Export only synthetic test records from the CI service container.
docker exec -e PGPASSWORD="$PGPASSWORD" "$CI_POSTGRES_CONTAINER" \
  pg_dump --username=biblioteca_ci --dbname=biblioteca_ci \
  --format=custom --no-owner --no-acl > "$temp_dir/biblioteca-ci.dump"
test -s "$temp_dir/biblioteca-ci.dump"

docker exec -e PGPASSWORD="$PGPASSWORD" "$CI_POSTGRES_CONTAINER" \
  createdb --username=biblioteca_ci biblioteca_restore_ci
docker exec -i -e PGPASSWORD="$PGPASSWORD" "$CI_POSTGRES_CONTAINER" \
  pg_restore --username=biblioteca_ci --dbname=biblioteca_restore_ci \
  --exit-on-error --no-owner --no-acl < "$temp_dir/biblioteca-ci.dump"

for table in app_users content_records audit_events; do
  source_rows="$(docker exec -e PGPASSWORD="$PGPASSWORD" "$CI_POSTGRES_CONTAINER" \
    psql --username=biblioteca_ci --dbname=biblioteca_ci -Atqc "SELECT count(*) FROM public.$table")"
  restored_rows="$(docker exec -e PGPASSWORD="$PGPASSWORD" "$CI_POSTGRES_CONTAINER" \
    psql --username=biblioteca_ci --dbname=biblioteca_restore_ci -Atqc "SELECT count(*) FROM public.$table")"
  if [[ "$source_rows" != "$restored_rows" ]]; then
    echo "::error::Restored fixture count differs for $table" >&2
    exit 1
  fi
  echo "OK: synthetic table $table matches ($restored_rows rows)"
done
echo "OK: disposable PostgreSQL 16 dump and restore passed (no production data)."
