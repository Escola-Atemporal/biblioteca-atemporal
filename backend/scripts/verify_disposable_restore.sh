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

# All following operations target a disposable CI container with synthetic rows.
# Guarantee that even the audit table has a nonempty fixture for hash comparison.
docker exec -e PGPASSWORD="$PGPASSWORD" "$CI_POSTGRES_CONTAINER" \
  psql --username=biblioteca_ci --dbname=biblioteca_ci --no-psqlrc \
  -c "INSERT INTO audit_events(actor_subject,action,details) VALUES('ci-restore-fixture','backup.synthetic', '{}'::jsonb)"

# Export only synthetic test records from the CI service container.
docker exec -e PGPASSWORD="$PGPASSWORD" "$CI_POSTGRES_CONTAINER" \
  pg_dump --username=biblioteca_ci --dbname=biblioteca_ci \
  --format=custom --no-owner --no-acl > "$temp_dir/biblioteca-ci.dump"
test -s "$temp_dir/biblioteca-ci.dump"

# Evidence manifest hashes synthetic archive bytes only; never exports from Neon.
python scripts/backup_evidence.py manifest \
  --archive "$temp_dir/biblioteca-ci.dump" \
  --out "$temp_dir/biblioteca-ci.manifest.json"
python scripts/backup_evidence.py verify \
  --archive "$temp_dir/biblioteca-ci.dump" \
  --manifest "$temp_dir/biblioteca-ci.manifest.json" \
  --max-age-hours 1

# CI deliberately simulates a second directory ON THE SAME RUNNER.
# This is NOT an external/offsite copy or a real backup of institutional data.
mkdir -m 700 "$temp_dir/secondary-fixture"
install -m 600 "$temp_dir/biblioteca-ci.dump" "$temp_dir/secondary-fixture/biblioteca-ci.dump"
install -m 600 "$temp_dir/biblioteca-ci.manifest.json" \
  "$temp_dir/secondary-fixture/biblioteca-ci.manifest.json"
python scripts/backup_evidence.py verify \
  --archive "$temp_dir/secondary-fixture/biblioteca-ci.dump" \
  --manifest "$temp_dir/secondary-fixture/biblioteca-ci.manifest.json"

# A corrupted copy must be rejected even if metadata still exists.
install -m 600 "$temp_dir/secondary-fixture/biblioteca-ci.dump" "$temp_dir/tampered.dump"
printf 'x' >> "$temp_dir/tampered.dump"
if python scripts/backup_evidence.py verify \
  --archive "$temp_dir/tampered.dump" \
  --manifest "$temp_dir/secondary-fixture/biblioteca-ci.manifest.json"; then
  echo "::error::Tampered synthetic archive was incorrectly accepted" >&2
  exit 1
fi

# Demonstrate retention-planning logic only. The approved policy below is
# a synthetic CI fixture and must NEVER be used for real customer backups.
printf '{"status":"approved","approved_by":"synthetic-ci-only","keep_days":1}\n' \
  > "$temp_dir/ci-retention-policy.json"
python scripts/backup_evidence.py retention-preview \
  --directory "$temp_dir/secondary-fixture" \
  --policy "$temp_dir/ci-retention-policy.json"

# The archive must be readable and contain all required tables before restore.
docker exec -i -e PGPASSWORD="$PGPASSWORD" "$CI_POSTGRES_CONTAINER" \
  pg_restore --list < "$temp_dir/biblioteca-ci.dump" > "$temp_dir/archive-toc.txt"
for table in app_users content_records audit_events; do
  if ! grep -Eq " TABLE public $table " "$temp_dir/archive-toc.txt"; then
    echo "::error::Backup archive missing required table: $table" >&2
    exit 1
  fi
done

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
  if [[ "$source_rows" -eq 0 ]]; then
    echo "::error::Synthetic fixture has no records in $table; restore check is not meaningful" >&2
    exit 1
  fi

  case "$table" in
    app_users) pk="identity_subject" ;;
    content_records) pk="id" ;;
    audit_events) pk="id" ;;
  esac
  sql="SELECT COALESCE(md5(string_agg(row_to_json(t)::text, '|' ORDER BY t.${pk}::text)), md5('')) FROM public.${table} AS t"
  source_digest="$(docker exec -e PGPASSWORD="$PGPASSWORD" "$CI_POSTGRES_CONTAINER" \
    psql --username=biblioteca_ci --dbname=biblioteca_ci -Atqc "$sql")"
  restored_digest="$(docker exec -e PGPASSWORD="$PGPASSWORD" "$CI_POSTGRES_CONTAINER" \
    psql --username=biblioteca_ci --dbname=biblioteca_restore_ci -Atqc "$sql")"
  if [[ -z "$source_digest" || "$source_digest" != "$restored_digest" ]]; then
    echo "::error::Restored row fingerprint differs for $table" >&2
    exit 1
  fi
  echo "OK: synthetic table $table matches in count and complete row fingerprint ($restored_rows rows)"
done
echo "OK: disposable PostgreSQL 16 dump and restore passed (synthetic rows, no production data)."
