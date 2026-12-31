#!/usr/bin/env bash
# Nightly dump of the demo database. Keeps the last 14.
set -euo pipefail
umask 077
DEST=/opt/ctrlvalue/backups
mkdir -p "$DEST"
file="$DEST/ctrlvalue-$(date -u +%Y%m%d-%H%M%S).dump"
trap 'rm -f "$file.part"' EXIT
/opt/ctrlvalue/app/ctrlvalue.sh exec -T postgres pg_dump -U ctrlvalue -d ctrlvalue -Fc >"$file.part"
mv "$file.part" "$file"
ls -1t "$DEST"/ctrlvalue-*.dump | tail -n +15 | xargs -r rm -f
echo "backup written: $file ($(du -h "$file" | cut -f1))"
