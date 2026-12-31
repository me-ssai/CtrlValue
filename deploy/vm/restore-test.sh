#!/usr/bin/env bash
# Check that a backup restores: load it into a scratch database, count rows, drop the scratch.
# Usage: restore-test.sh [dump file]   (default: the newest backup)
set -euo pipefail
file=${1:-$(ls -1t /opt/ctrlvalue/backups/ctrlvalue-*.dump | head -1)}
pg() { /opt/ctrlvalue/app/ctrlvalue.sh exec -T postgres "$@"; }
trap 'pg dropdb -U ctrlvalue --if-exists restore_test' EXIT
pg createdb -U ctrlvalue restore_test
pg pg_restore -U ctrlvalue -d restore_test --exit-on-error <"$file"
for db in ctrlvalue restore_test; do
  echo "$db: $(pg psql -U ctrlvalue -d "$db" -Atc "select count(*) || ' tables' from information_schema.tables where table_schema='public'")"
done
