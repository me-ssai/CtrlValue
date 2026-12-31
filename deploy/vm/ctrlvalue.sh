#!/usr/bin/env bash
# Start or stop the demo stack, or pass any other command to docker compose. Includes the tunnel only when a token is stored.
set -euo pipefail
cd /opt/ctrlvalue/app
compose=(docker compose --env-file /opt/ctrlvalue/secrets.env)
grep -q '^CTRLVALUE_TUNNEL_TOKEN=.' /opt/ctrlvalue/secrets.env && compose+=(--profile tunnel)
case "${1:-}" in
  start) "${compose[@]}" up -d --pull missing --remove-orphans ;;
  stop)  "${compose[@]}" --profile tunnel stop ;;
  *)     "${compose[@]}" "$@" ;;
esac
