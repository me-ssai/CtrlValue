#!/usr/bin/env bash
# Write /opt/ctrlvalue/secrets.env (root only). Run as root. Never prints secret values.
# Database password and keys are generated here once and reused. The tunnel token comes from Azure
# Key Vault through the VM's managed identity, and is optional.
set -euo pipefail
umask 077
DIR=/opt/ctrlvalue
VAULT=$(sed -n 's/^KEY_VAULT=//p' "$DIR/app/vm.env" | tr -d '\r')

if [[ ! -f "$DIR/generated.env" ]]; then
  tmp=$(mktemp "$DIR/.gen.XXXXXX")
  { echo "DB_PASSWORD=$(openssl rand -hex 24)"
    echo "JWT_SECRET=$(openssl rand -hex 32)"
    echo "ENCRYPTION_KEY=$(openssl rand -base64 32)"; } >"$tmp"
  mv "$tmp" "$DIR/generated.env"
  echo "generated new database password and keys"
fi

tmp=$(mktemp "$DIR/.sec.XXXXXX"); body=$(mktemp)
trap 'rm -f "$tmp" "$body"' EXIT
cat "$DIR/generated.env" >"$tmp"
if [[ -n "$VAULT" ]]; then
  bearer=$(curl -fsS -m 20 -H Metadata:true \
    'http://169.254.169.254/metadata/identity/oauth2/token?api-version=2018-02-01&resource=https%3A%2F%2Fvault.azure.net' | jq -r .access_token)
  code=$(curl -sS -m 20 -o "$body" -w '%{http_code}' -H "Authorization: Bearer $bearer" \
    "https://$VAULT.vault.azure.net/secrets/ctrlvalue-tunnel-token?api-version=7.4")
  case "$code" in
    200) echo "CTRLVALUE_TUNNEL_TOKEN=$(jq -r .value "$body")" >>"$tmp"; echo "loaded tunnel token" ;;
    404) echo "no tunnel token stored yet: starting without the tunnel" ;;
    *)   echo "ERROR: Key Vault returned HTTP $code" >&2; exit 1 ;;
  esac
fi
mv "$tmp" "$DIR/secrets.env"
