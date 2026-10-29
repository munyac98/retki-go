#!/usr/bin/env bash
# Run on GitHub's runner. Never copy app credentials to CI or disable host verification.
set +x
set -euo pipefail
umask 077
[[ ${1:-} == deploy || ${1:-} == status ]] || exit 2
[[ ${DEPLOY_HOST:-} =~ ^[a-zA-Z0-9][a-zA-Z0-9.:-]*$ ]] || exit 2
port=${DEPLOY_PORT:-22}
[[ $port =~ ^[0-9]{1,5}$ ]] && (( port > 0 && port < 65536 )) || exit 2
: "${DEPLOY_SSH_KEY:?Set DEPLOY_SSH_KEY}" "${DEPLOY_KNOWN_HOSTS:?Set verified DEPLOY_KNOWN_HOSTS}"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM
printf '%s\n' "$DEPLOY_SSH_KEY" >"$work/key"
printf '%s\n' "$DEPLOY_KNOWN_HOSTS" >"$work/known_hosts"
ssh -F /dev/null -i "$work/key" -p "$port" -l retki-deploy -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o "UserKnownHostsFile=$work/known_hosts" -o ConnectTimeout=15 -- "$DEPLOY_HOST" "$1"
