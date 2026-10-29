# How Retki deployment works

This explains the implementation and its limits. The copy-and-paste setup steps
are in [Deploy on OVHcloud](deploy-ovh.md). Nothing has been provisioned yet;
GitHub deployment is disabled until configured. Terraform is left out for now.

## What runs where

Your domain stays in Route 53. Its DNS record sends visitors to the OVH VPS.
Caddy accepts their HTTPS requests and forwards them to the Go application.
The app reads and writes PostgreSQL; Redis holds temporary rate-limit counters.
The app serves its own HTML and bundled JavaScript, so there is no Node server.

| Component | Purpose | Persistent data |
| --- | --- | --- |
| Caddy | HTTPS certificates, redirects and proxy | Certificate state in Docker volumes |
| Retki | Pages, accounts, rides, routes and API | PostgreSQL; its container filesystem is read-only |
| PostgreSQL 17 | Authoritative application data | Dedicated Docker volume |
| Redis | Shared limits on login and routing requests | Disposable; no saved database |
| Restic + systemd timers | Encrypted remote backups and scheduled recovery checks | Independent S3-compatible bucket |

Only ports 80/443 and SSH are public. PostgreSQL, Redis and the app have no
published host ports. Docker-published ports can bypass UFW, so private services
must stay unpublished even with a firewall enabled. No routing engine is
self-hosted; external routing, terrain matching, maps and email remain provider
integrations.

## First setup versus everyday releases

The one-time bootstrap installs Docker/Compose and backup tools, creates admin
and restricted deploy accounts, installs the stack, configures the firewall,
disables SSH password/root login, and enables security updates. It generates
separate database administrator, application and backup-encryption secrets.
It starts private data services and creates the restricted application database
role and required search/geographic extensions. It preserves existing app
credentials on rerun. It targets a fresh Ubuntu 24.04 VPS.

You still order the server, choose the domain, supply public SSH keys, point DNS,
and configure the provider accounts. Their private credentials stay in root-only
files under `/etc/retki`; the app needs them at runtime, not during image builds.
The administrator private key stays on your machine. GitHub gets a separate
restricted deployment key and a verified server host key.

Everyday release sequence:

1. A pull request runs secret scanning, Go checks, mapper checks, database
   migration/access tests and the production image build.
2. Once merged to main, those checks must pass before the same built image is
   published to GitHub Container Registry (GHCR). CI does not build another
   potentially different image for production.
3. GitHub connects using verified SSH and passes the immutable image digest,
   commit and a short-lived registry token. The server checks that repository
   and image revision match the expected release.
4. The host checks disk/memory headroom, serializes deployments, and ignores
   older or already completed workflow runs. Main releases are not cancelled
   halfway through by a newer push.
5. It downloads the image and uploads a database backup **before** migrating.
   If backup or migration fails, the running application image stays in place.
6. It starts the new app, checks its exact release plus PostgreSQL/Redis
   readiness, and records the successful version atomically. If app readiness
   fails, it attempts to restart the previous application image.
7. The first release also backs up its initialized schema and restores that
   backup into an isolated temporary database to check recovery.

A single VPS can briefly interrupt requests while replacing the app container.
This is not high availability. Migrations must remain compatible with the old
app while they run. Automatic or manual app rollback does not undo migrations.
An interrupted migration can also have committed earlier migration files; a
failed release is not a guarantee that the schema never changed.

CI deploys application images only. Changes to host scripts, Compose, Caddy,
security rules or pinned infrastructure images need an administrator to transfer
the reviewed checkout and rerun bootstrap, then verify the services. Database
major upgrades require their own backup/upgrade plan. Do not assume merging
host configuration automatically changes the VPS.

## Security boundaries

- CI dependencies and infrastructure images are pinned. Updates happen through
  reviewed changes; pinning does not automatically keep versions patched.
- The app runs without root, extra Linux capabilities or a writable root
  filesystem. Production auth bypass is disabled and cookies require HTTPS.
- The app's `retki` database role owns its database/schema for migrations but
  cannot administer the PostgreSQL server, create roles/databases, replicate
  or bypass row-security policies by role attribute. It still has broad access
  to application data; this is not per-table runtime privilege separation.
- The deploy SSH account allows only deploy/status commands. It has no general
  shell, port forwarding or Docker-group membership. It can deploy application
  code, so protect the deploy key and main branch accordingly.
- Caddy replaces incoming client-IP headers before the app trusts them for rate
  limits. Adding Cloudflare or another proxy requires reviewing this boundary.
- Temporary registry credentials are deleted after deployment. Secret files and
  database exports are excluded from Git/build contexts; scans remain enabled.
- The database administrator password is mounted only into PostgreSQL. The app
  receives its own password. Root/Docker administrators can still access secrets.
- OS security updates run automatically, but reboots and pinned container image
  updates need maintenance. Check pending reboots weekly.

## Backups and monitoring

There is a daily encrypted database backup plus one before each release.
Retention keeps 7 daily, 4 weekly and 3 monthly snapshots. A weekly task downloads
and restores a snapshot in a network-isolated, temporary PostgreSQL container.
The first production release runs that check too. Interrupted backup/restore
helpers clean up temporary files and containers when they receive termination.

Keep the Restic encryption password and provider recovery details outside the
VPS. A bucket full of encrypted files is useless without that password. The
backup contains the database, not your server credentials or certificate state.
The replacement-host restore helper refuses a deployed or nonempty database
and restores tables under the application owner in one transaction.
Daily logical backups mean up to a day's data loss after complete host failure;
this setup does not provide continuous point-in-time recovery.

The opt-in hourly GitHub Uptime workflow checks public health and latency. Its
SSH check verifies the release, Redis, disk/memory headroom, backup age (36 hours)
and restore-check age (8 days). Enable workflow failure notifications. It is
hourly monitoring, not instant paging, and GitHub schedules may run late.
The capacity check fails below 10% free disk or 1 GiB free, or below 128 MiB
available memory. These are basic guardrails, not a performance forecast.

Docker logs rotate; root-only deployment/backup logs also rotate. No paid
observability service is required initially. Use the operations runbook to
investigate latency and query problems before buying more capacity.

## Cost and operational tradeoffs

The intended baseline is one VPS, existing domain/DNS, backup object storage,
and whatever maps/email/routing usage the app consumes. GitHub Actions/artifact
storage/registry usage must fit your account allowances or incur their own
charges. Short-lived artifacts and hourly checks reduce that usage; they do not
promise a zero bill. No paid worker, Kubernetes cluster, managed database or
separate frontend host is part of this deployment.

OVH pricing still needs checkout verification for region, currency, commitment,
renewal and tax. Set provider billing notifications. A single host is cheaper to
operate in resources but leaves recovery and maintenance with us.

## Files and remaining acceptance

| Files | Responsibility |
| --- | --- |
| `deploy/vps/bootstrap.sh` | Host packages, accounts, security defaults and initial setup |
| `deploy/vps/compose.yaml`, `Caddyfile` | Services, private networks, limits and HTTPS |
| `deploy/vps/bin/*`, `lib.sh` | Deployment, rollback, database setup, backups and recovery checks |
| `deploy/vps/systemd/*` | Daily backups and weekly restore scheduling |
| `.github/workflows/ci.yml` | Validation, opt-in publication and deployment |
| `.github/workflows/uptime.yml` | Opt-in public and server checks |
| `docs/deploy-ovh.md` | Setup, release and recovery instructions |

Local checks cover workflow/shell validation, production startup, release failure
handling, private ports, client-IP spoof rejection, migrations and database
recovery. They do not prove OVH firewall/SSH behavior, DNS/HTTPS issuance, real
remote storage, email delivery, routing/gravel quality or hosted load capacity.
Those need the actual VPS and credentials. Complete a replacement-host recovery
rehearsal before treating disaster recovery as proven.
