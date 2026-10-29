#!/usr/bin/env bash
# Shared root-owned server helpers. Application credentials are never sourced here.
set -euo pipefail
umask 077
[[ $EUID == 0 ]] || { echo 'Run as root.' >&2; exit 1; }
RETKI_HOME=/opt/retki
RETKI_ETC=/etc/retki
RETKI_STATE=/var/lib/retki
private_file() {
  [[ -f $1 && ! -L $1 && $(stat -c '%u %a' "$1") == '0 600' ]] || {
    echo "Expected a root-owned 0600 configuration file: $1" >&2; exit 1;
  }
}
private_file "$RETKI_ETC/stack.env"
# This file is installed by the administrator and contains no app secrets.
source "$RETKI_ETC/stack.env"
stack() {
  local release=$1; shift
  docker compose --project-name retki --env-file "$RETKI_ETC/stack.env" --env-file "$release" -f "$RETKI_HOME/compose.yaml" "$@"
}
ready() {
  local release=$1 expected=$2 payload
  for _ in {1..20}; do
    payload=$(stack "$release" exec -T app wget -q -T 5 -O - http://127.0.0.1:3001/api/ready 2>/dev/null) || payload='{}'
    if printf '%s' "$payload" | python3 -c 'import json,sys; p=json.load(sys.stdin); sys.exit(not(p.get("ok") and p.get("release")==sys.argv[1] and p.get("checks",{}).get("rateLimitStore")=="ok"))' "$expected" 2>/dev/null; then return 0; fi
    sleep 2
  done
  return 1
}
backup_config() {
  private_file "$RETKI_ETC/backup.env"
  set -a; source "$RETKI_ETC/backup.env"; set +a
  private_file "${RESTIC_PASSWORD_FILE:?Set RESTIC_PASSWORD_FILE}"
  [[ ${RESTIC_REPOSITORY:-} == s3:* && $RESTIC_REPOSITORY != *'@'* && $RESTIC_REPOSITORY != *'?'* ]] || {
    echo 'Configure an off-server S3 repository without credentials in its URL.' >&2; exit 1;
  }
  if grep -q REPLACE_ME "$RETKI_ETC/backup.env"; then
    echo 'Complete backup.env before initializing or using backups.' >&2; exit 1
  fi
  export RESTIC_CACHE_DIR=/var/cache/retki-restic
}

capacity() {
  python3 - <<'PYTHON'
import shutil
from pathlib import Path
for path in ('/var/lib/retki', '/var/lib/docker'):
    usage = shutil.disk_usage(path)
    if usage.free < max(1024**3, usage.total // 10):
        raise SystemExit(f'Low disk space on {path}; retain current/previous images when reclaiming space.')
values = dict(line.split(':', 1) for line in Path('/proc/meminfo').read_text().splitlines())
if int(values['MemAvailable'].split()[0]) < 128 * 1024:
    raise SystemExit('Available host memory is below 128 MiB; investigate before deploying.')
PYTHON
}
