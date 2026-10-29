# Deploy Retki on an OVHcloud VPS

Chosen production path: one Ubuntu 24.04 LTS VPS, preferably in Canada, with
4 GB RAM. Docker Compose runs Caddy, Retki, PostgreSQL 17 and Redis. Only Caddy
and SSH are public. Route 53 continues to host DNS. Terraform is not required.
Nothing has been purchased, connected to a production server or deployed yet.
For the rationale and full release flow, see [the DevOps overview](devops-overview.md).

## What you still do once

1. Order the VPS and select Ubuntu 24.04 LTS and your SSH public key. Confirm
   Canadian availability, currency, commitment, renewal rate and tax in checkout.
   The Canadian VPS page advertised VPS-1 from $6.20/month when reviewed on
   2026-10-29; this is not a checkout quote. Select a daily provider backup if
   included, but keep the independent database backup below too.
2. Choose a hostname. In Route 53 create an A record pointing to the VPS IPv4.
   Add AAAA only if IPv6 is configured and reachable. No AWS access keys are
   needed by the app for DNS; Caddy obtains HTTPS certificates over ports 80/443.
3. Create separate Ed25519 SSH keys for your administrator login and GitHub
   deployment. Keep the administrator private key on your machine. Put only the
   deploy private key in GitHub's `production` environment secret later.
4. Prepare a Resend verified sender, a domain-restricted public Mapbox token,
   and a BRouter endpoint approved for production routing **and surface matching**.
   Confirm its terms and capacity before launch; a free public endpoint is not
   a production service guarantee. This VPS does not host global routing data.
5. Create a private S3-compatible bucket outside this VPS. Give the backup user
   list access to the bucket prefix and read/write/delete access to objects in
   that prefix only. Retention needs delete access. Store the bucket credentials
   on the server; do not give them to CI. Check storage/request/egress prices.

The setup script automates host packages, Docker, account permissions, SSH
hardening, firewall, security updates, Compose installation and backup timers.
It does not order the VPS, configure provider accounts or modify DNS.

## Bootstrap the host

Use the initial `ubuntu` SSH login provided by OVH. Verify its host fingerprint
through the OVH console before accepting it. Transfer this checkout and the two
**public** key files to the server; exclude `.git`, `.env*`, node_modules, private
keys and database exports. A local source archive avoids copying credentials:

```sh
# On your machine, after the deployment change is committed:
git archive --format=tar HEAD > /tmp/retki-source.tar
scp /tmp/retki-source.tar admin.pub deploy.pub ubuntu@VPS_IP:/tmp/
```

Then, on the server:

```sh
mkdir -p ~/retki-source
tar -xf /tmp/retki-source.tar -C ~/retki-source
cd ~/retki-source
sudo bash deploy/vps/bootstrap.sh \
  --domain rides.example.ca \
  --image-repository ghcr.io/YOUR_OWNER/YOUR_REPO \
  --admin-key-file /tmp/admin.pub \
  --deploy-key-file /tmp/deploy.pub
```

Use a **lowercase** GHCR owner/repository. Test a new SSH session as `retki-admin`
with your administrator key before closing the original connection. Password
login and root SSH login are disabled; OVH console access remains the recovery
path. Bootstrap preserves an existing app configuration and database password;
it refuses a different hostname/repository on rerun. Run it on a fresh VPS,
not a machine with another application or firewall policy.

The deploy user cannot open a shell, forward ports, read app secrets or run
arbitrary sudo commands. Its forced command allows only release deployment and
status checks. The administrator account has full sudo access.

## Configure credentials and backups

Edit the root-only files directly on the VPS:

```sh
sudoedit /etc/retki/app.env
sudoedit /etc/retki/backup.env
```

`DATABASE_URL` and separate database administrator/application passwords are
generated. Keep the generated database URL intact; it connects as the restricted
`retki` role. The administrator credential is not passed to the app. Replace every `REPLACE_ME` value and the example
email sender. Compose reads app.env as dotenv data; backup.env is trusted root
shell configuration, so quote its values appropriately. All files in
`/etc/retki` must remain root-owned and mode 0600. Do not put production values
in the checkout, chat, screenshots, CI variables or build arguments.

Copy `/etc/retki/restic-password` into your password manager, and preserve the
bucket location/access recovery instructions there. Losing that password makes
encrypted backups unrecoverable. Independently preserve app/email credentials;
the backup intentionally contains the database, not server configuration.

```sh
sudo retki-backup init   # Once for a NEW repository; do not rerun to test it.
sudo retki-backup        # Confirms the export can be uploaded before enabling CD.
```

The empty initial database is not a launch restore check. The first release
uploads a second backup after migration and verifies its restore automatically.
Daily backups retain 7 daily, 4 weekly and 3 monthly snapshots; weekly restore
checks download a snapshot into a network-isolated disposable PostgreSQL
container. These are logical backups, not continuous point-in-time recovery:
expected data loss can reach one day if the VPS is lost between backups.
Provider snapshots are an additional recovery option, not the only copy.

## Enable GitHub CI/CD

The repository must exist on GitHub before this is active. This checkout has no
remote configured. Keep `DEPLOY_ENABLED` unset until the server, DNS, credentials
and backup repository are ready. No push is authorized by this guide.

Create GitHub environment `production` and restrict its deployment branches to
`main`. Set these environment secrets:

| Secret | Value |
| --- | --- |
| `DEPLOY_SSH_KEY` | Dedicated deploy private key, never your administrator key |
| `DEPLOY_KNOWN_HOSTS` | Verified OpenSSH known_hosts entry for the VPS |

Obtain the host public key/fingerprint through your verified administrator
connection or OVH console. `ssh-keyscan` alone does not verify identity. For a
nonstandard SSH port, the known_hosts hostname must use `[host]:port` format.

Set repository variables:

| Variable | Value |
| --- | --- |
| `DEPLOY_HOST` | VPS IP or stable SSH hostname |
| `DEPLOY_PORT` | SSH port, normally `22` |
| `PUBLIC_BASE_URL` | `https://rides.example.ca` |
| `DEPLOY_ENABLED` | `true` once all prerequisites above pass |

Require CI's `secrets`, `verify`, `mapper`, `migrations` and `container` checks
on main. Use normal pull requests. Production environment reviewers are
optional if your GitHub plan supports them. Enable workflow failure
notifications; the uptime job does not send separate email or SMS itself.

For each main push, CI validates the app, mapper, schema and secret history,
builds one image, then publishes that **same** image to GHCR. Deployment uses its
immutable digest, with the short-lived GitHub token passed over verified SSH.
No permanent registry credential or app secret is saved in CI or on the host.
The package inherits access from its linked repository; if pulling is denied,
check package Actions access before adding personal tokens.

The host serializes releases, rejects superseded run numbers, backs up the
database, applies migrations, starts the app and verifies its commit and Redis
readiness. A failed migration leaves the existing image running. A failed app
readiness check attempts application rollback. This single-host release can
briefly interrupt requests; it does not provide zero-downtime or high
availability. Keep migrations backward compatible. Code rollback never reverses
schema changes automatically.

The hourly Uptime workflow checks the public URL and, when deployment is enabled,
SSH status including disk/memory headroom, backup freshness (36 hours) and restore freshness (8 days).
This is a low-cost check, not minute-by-minute incident detection.

## Acceptance before sharing the URL

- Verify HTTPS, login email, secure cookies, ordinary-account access isolation,
  route save/edit/delete, GPX import/export, named variants and mobile controls.
- Confirm gravel matching on a known Dundas Valley route with the production
  routing endpoint. Unknown coverage must not become assumed paved coverage.
- Run `go run ./cmd/checkrelease -url https://rides.example.ca` from your machine.
- Run `sudo retki-receive-release status` and the Uptime workflow manually.
- Review `docker stats --no-stream`, free disk and memory on this actual VPS.
  Local benchmarks do not establish hosted capacity.
- Confirm Route 53/domain renewal, VPS and provider usage billing alerts.

## Routine operations and recovery

As `retki-admin`:

```sh
sudo docker compose --project-name retki \
  --env-file /etc/retki/stack.env --env-file /var/lib/retki/release.env \
  -f /opt/retki/compose.yaml ps
sudo retki-receive-release status
sudo systemctl list-timers 'retki-*'
sudo retki-backup
sudo retki-restore-check
sudo retki-rollback
```

The rollback helper restores the previous local application image, preserving
the latest deployment counter. Inspect the private `/var/log/retki/deploy.log`
if readiness fails; database migrations remain applied. A rollback across a
breaking schema change needs a separate recovery plan. Roll forward with a new
commit after a manual rollback; rerunning an old workflow is intentionally ignored.
Do not prune the current or previous app images.

For complete host loss, provision a replacement, install the same files and
restore your saved credentials/restic password. Download the desired snapshot
with `sudo restic` using the variables from backup.env; do not print the values.
Before directing traffic to it, run `sudo retki-restore-check` to verify the
remote snapshot in a disposable database. Then restore the same downloaded
archive on the replacement host:

```sh
sudo retki-restore-database /root/recovery/var/backups/retki/current/retki.dump
```

That path assumes Restic restored into `/root/recovery`. The archive must be
root-owned, mode 0600. The helper requires an unused host (`DEPLOY_RUN=0`), a
stopped app and a database with no application tables. It restores atomically
as the normal database owner, preserving extension administration separately.
It refuses an existing application's database. Deploy compatible code, repeat
acceptance and only then move DNS. Never restore over the live database as a
casual troubleshooting step. A complete host replacement rehearsal remains a
production acceptance task; the scheduled drill verifies database recovery only.

Security updates are automatic; reboots are deliberately manual. Review
`/var/run/reboot-required` weekly and schedule a reboot when needed. Review
pinned image updates monthly through a PR; they are not automatically upgraded.
Inspect disk usage and remove unused images selectively, keeping current and
previous releases. Docker and private helper logs rotate. Do not run Compose
`down -v`: it removes production volumes. Restrict SSH further to your IP if
practical, accounting for GitHub-hosted runner access.

Sources: [OVH Canadian VPS plans](https://www.ovhcloud.com/en-ca/vps/),
[OVH VPS setup](https://support.us.ovhcloud.com/hc/en-us/articles/360009253639-Getting-started-with-a-VPS),
[Docker Ubuntu installation](https://docs.docker.com/engine/install/ubuntu/),
[GHCR authentication](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry),
[Restic S3 repositories](https://restic.readthedocs.io/en/stable/030_preparing_a_new_repo.html).
