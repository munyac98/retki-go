#!/usr/bin/env bash
# Run from this checkout on a fresh Ubuntu 24.04 VPS as root.
set -euo pipefail
umask 077
[[ $EUID == 0 ]] || { echo 'Run with sudo.' >&2; exit 1; }
domain='' repository='' admin_key='' deploy_key=''
while (( $# )); do
  case $1 in
    --domain) domain=${2:?}; shift 2 ;;
    --image-repository) repository=${2:?}; shift 2 ;;
    --admin-key-file) admin_key=${2:?}; shift 2 ;;
    --deploy-key-file) deploy_key=${2:?}; shift 2 ;;
    *) echo 'Required: --domain HOST --image-repository ghcr.io/owner/repo --admin-key-file FILE --deploy-key-file FILE' >&2; exit 2 ;;
  esac
done
[[ $domain =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$ && $domain == *.* && $domain != *..* ]] || exit 2
[[ $repository =~ ^ghcr.io/[a-z0-9][a-z0-9._-]*/[a-z0-9][a-z0-9._-]*$ ]] || exit 2
source /etc/os-release
[[ $ID == ubuntu && $VERSION_ID == 24.04 ]] || { echo 'Use a fresh Ubuntu 24.04 LTS VPS.' >&2; exit 1; }
for key in "$admin_key" "$deploy_key"; do
  [[ -f $key && $(awk 'END {print NR}' "$key") == 1 ]] || exit 2
  [[ $(awk '{print $1}' "$key") == ssh-ed25519 ]] || { echo 'Supply plain Ed25519 public keys, one per file.' >&2; exit 2; }
  ssh-keygen -lf "$key" >/dev/null
done
# A failed rerun must not silently repoint an existing installation.
if [[ -f /etc/retki/stack.env ]]; then
  grep -qxF "DOMAIN=$domain" /etc/retki/stack.env
  grep -qxF "IMAGE_REPOSITORY=$repository" /etc/retki/stack.env
fi
origin=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl gnupg openssl python3 restic ufw unattended-upgrades logrotate
install -d -m 755 /etc/apt/keyrings
curl --fail --silent --show-error --location https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod 644 /etc/apt/keyrings/docker.asc
printf 'deb [arch=%s signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu noble stable\n' "$(dpkg --print-architecture)" >/etc/apt/sources.list.d/docker.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
systemctl enable --now docker
install -d -m 755 /opt/retki
install -d -m 700 /etc/retki /var/lib/retki /var/log/retki /var/backups/retki /var/backups/retki/current /var/cache/retki-restic
install -m 644 "$origin/compose.yaml" "$origin/Caddyfile" "$origin/lib.sh" /opt/retki/
install -m 644 "$origin/../../scripts/database-recovery.py" /opt/retki/
for helper in backup restore-check receive-release rollback gateway database-init restore-database; do
  install -m 755 "$origin/bin/$helper" "/usr/local/sbin/retki-$helper"
done
printf 'DOMAIN=%s\nIMAGE_REPOSITORY=%s\n' "$domain" "$repository" >/etc/retki/stack.env
if [[ ! -f /etc/retki/postgres-admin-password ]]; then openssl rand -hex 24 >/etc/retki/postgres-admin-password; fi
if [[ ! -f /etc/retki/postgres-password ]]; then openssl rand -hex 24 >/etc/retki/postgres-password; fi
if [[ ! -f /etc/retki/app.env ]]; then
  python3 - "$origin/app.env.example" <<'PY'
from pathlib import Path
import sys
password = Path('/etc/retki/postgres-password').read_text().strip()
Path('/etc/retki/app.env').write_text(Path(sys.argv[1]).read_text().replace('GENERATED_PASSWORD', password))
PY
fi
if [[ ! -f /etc/retki/backup.env ]]; then install -m 600 "$origin/backup.env.example" /etc/retki/backup.env; fi
if [[ ! -f /etc/retki/restic-password ]]; then openssl rand -hex 32 >/etc/retki/restic-password; fi
if [[ ! -f /var/lib/retki/release.env ]]; then
  printf 'APP_IMAGE=retki-not-deployed:latest\nRELEASE_SHA=unreleased\nDEPLOY_RUN=0\n' >/var/lib/retki/release.env
fi
chmod 600 /etc/retki/* /var/lib/retki/*.env
for account in retki-admin retki-deploy; do
  if ! id "$account" >/dev/null 2>&1; then useradd -m -s /bin/bash "$account"; fi
  install -d -m 700 -o "$account" -g "$account" "/home/$account/.ssh"
done
install -m 600 -o retki-admin -g retki-admin "$admin_key" /home/retki-admin/.ssh/authorized_keys
printf 'restrict,command="/usr/local/sbin/retki-gateway" %s\n' "$(cat "$deploy_key")" >/home/retki-deploy/.ssh/authorized_keys
chown retki-deploy:retki-deploy /home/retki-deploy/.ssh/authorized_keys
chmod 600 /home/retki-deploy/.ssh/authorized_keys
printf 'retki-admin ALL=(ALL) NOPASSWD: ALL\n' >/etc/sudoers.d/retki-admin
printf 'retki-deploy ALL=(root) NOPASSWD: /usr/local/sbin/retki-receive-release deploy, /usr/local/sbin/retki-receive-release status\n' >/etc/sudoers.d/retki-deploy
chmod 440 /etc/sudoers.d/retki-*
visudo -cf /etc/sudoers.d/retki-admin
visudo -cf /etc/sudoers.d/retki-deploy
# Keep the current OVH SSH port, and add the administrator key before hardening.
ssh_port=$(/usr/sbin/sshd -T | awk '$1 == "port" {print $2; exit}')
[[ $ssh_port =~ ^[0-9]+$ ]] || exit 1
printf 'PasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin no\n' >/etc/ssh/sshd_config.d/00-retki.conf
/usr/sbin/sshd -t
systemctl reload ssh
ufw default deny incoming
ufw default allow outgoing
ufw limit "$ssh_port/tcp"
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable
cat >/etc/apt/apt.conf.d/20auto-upgrades <<'APT'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT
printf 'Unattended-Upgrade::Automatic-Reboot "false";\n' >/etc/apt/apt.conf.d/52retki
cat >/etc/logrotate.d/retki <<'ROTATE'
/var/log/retki/*.log {
    weekly
    rotate 4
    size 10M
    missingok
    notifempty
    compress
    copytruncate
    create 0600 root root
}
ROTATE
install -m 644 "$origin"/systemd/* /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now retki-backup.timer retki-restore-check.timer
# Only private data services start until app credentials and backups are configured.
docker compose --project-name retki --env-file /etc/retki/stack.env --env-file /var/lib/retki/release.env -f /opt/retki/compose.yaml up -d --wait postgres redis
/usr/local/sbin/retki-database-init
printf '\nBootstrap complete. Test a NEW retki-admin SSH login before closing this session.\nComplete /etc/retki/app.env and backup.env; keep restic-password off the VPS.\nInitialize backups, then follow docs/deploy-ovh.md before enabling CI deployment.\n'
