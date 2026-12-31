#!/usr/bin/env bash
# Install or refresh the demo from /opt/ctrlvalue/app. Run as root by deploy.cmd. Safe to re-run.
# Touches only /opt/ctrlvalue, ctrlvalue.service and its backup cron.
set -euo pipefail
APP=/opt/ctrlvalue/app
chmod 700 "$APP"/*.sh
chmod -R a+rX "$APP/api" "$APP/web"
chmod 644 "$APP/nginx.conf" "$APP/docker-compose.yml"

install -m 644 "$APP/ctrlvalue.service" /etc/systemd/system/ctrlvalue.service
printf '%s\n' '# Nightly CtrlValue demo database backup (UTC).' \
  '45 17 * * * root /opt/ctrlvalue/app/backup.sh >>/var/log/ctrlvalue-backup.log 2>&1' >/etc/cron.d/ctrlvalue-backup
chmod 644 /etc/cron.d/ctrlvalue-backup

systemctl daemon-reload
systemctl enable ctrlvalue.service
systemctl restart ctrlvalue.service
# The files behind the bind mounts were swapped, so recreate what uses them. The database is left up.
"$APP/ctrlvalue.sh" up -d --force-recreate --no-deps api web
"$APP/ctrlvalue.sh" ps
