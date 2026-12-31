# CtrlValue demo on a VM

Runs the public, read-only demo (site, API and Postgres) as one Docker Compose stack.

- **No open ports.** Visitors come in through an outbound Cloudflare tunnel.
- **Always demo mode.** nginx marks every API request as demo and passes on reads only.
- **Limited.** All containers together are capped at under 1 GB of memory.
- **Nothing is built on the VM.** Built files are uploaded and run on stock images.

## Deploy

1. Copy `vm.env.example` to `vm.env` and fill it in. It is git-ignored.
2. Run `build.cmd`, then `deploy.cmd`.

The database password and keys are generated on the VM the first time and stay there. The API creates
the database tables and the demo data when it first starts.

## Make it public

1. In Cloudflare, create a tunnel with a public hostname pointing to `http://web:80`.
2. Run `set-tunnel-token.ps1` and paste the token, then run `deploy.cmd` again.

## On the VM (as root)

| Task | Command |
|---|---|
| Status, logs | `/opt/ctrlvalue/app/ctrlvalue.sh ps`, `/opt/ctrlvalue/app/ctrlvalue.sh logs --tail 50 api` |
| Stop, start | `systemctl stop ctrlvalue`, `systemctl start ctrlvalue` |
| Back up now | `/opt/ctrlvalue/app/backup.sh` (runs nightly, keeps 14) |
| Check a backup restores | `/opt/ctrlvalue/app/restore-test.sh` |

Demo figures are generated relative to the day the database is first created, so "this month" figures
run out once that month has passed.
