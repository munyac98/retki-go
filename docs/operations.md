# Operations

For initial setup and recovery commands, use [deployment](deploy-ovh.md).
The intended production host is one OVH VPS. No production server has been
provisioned by this work; GitHub deployment stays disabled until configured.

## What runs

Route 53 points the domain at Caddy on the VPS. Caddy handles HTTPS and proxies
to Retki. The Go app serves HTML and embedded map assets, uses PostgreSQL for
persistent data and Redis for temporary rate limits. There is no Node server.

Only SSH and Caddy's ports 80/443 are public. PostgreSQL, Redis and the app have
no published host ports. Keep them that way: Docker-published ports can bypass
UFW. Caddy overwrites client-IP headers before the app uses them for rate limits;
review that boundary before adding another proxy or CDN.

## Releases

Pull requests run secret/vulnerability scanning, Go checks, mapper checks,
migration/access tests and a production image build. With `DEPLOY_ENABLED=true`,
a main push publishes that same validated image to GHCR and deploys by digest.

The restricted SSH deploy account accepts only deploy/status commands. It has
no interactive shell, forwarding or Docker-group access. It can deploy code,
so protect its key and main branch. CI uses a temporary registry token; app and
backup credentials remain in root-only files on the server.

The host checks capacity, serializes releases, rejects old workflow runs,
downloads the image, backs up the database and applies migrations. Backup or
migration failure leaves the current app image running. Readiness verifies the
new commit, PostgreSQL and Redis; failure attempts application rollback.
`sudo retki-rollback` restores the previous local app image manually.

App rollback does not reverse migrations. Earlier migration files may already
have committed when a later one fails. Keep releases backward compatible.
This single-host setup can briefly interrupt requests during replacement and
does not provide high availability.

CI updates app images only. Host script/Compose/Caddy changes require transferring
the reviewed checkout and rerunning bootstrap as an administrator. Database major
upgrades need a separate backup/upgrade plan. Keep current and previous app
images when reclaiming disk.

## Security and maintenance

The bootstrap installs Docker, accounts, firewall rules, security updates,
backup tools and schedules. It disables password/root SSH login. Test a new
administrator login before closing the initial session; OVH console access is
the recovery path.

The app runs as non-root with a read-only root filesystem and dropped extra
capabilities. Auth bypass is disabled and production cookies require HTTPS.
Its database role owns application tables for migrations but cannot administer
PostgreSQL, create roles/databases, replicate or execute server programs.
The administrator password is separate and is not passed to the app. Root and
Docker administrators can still access secrets.

OS security updates are automatic. Reboots and pinned container/action updates
are manual: check `/var/run/reboot-required` weekly and review dependencies
monthly. Pinning versions does not keep them patched automatically.

Docker logs and private helper logs rotate. Avoid raw SQL/coordinate/token logging.
Application logs include request/trace IDs and extra outcome logs for failed or
slower-than-two-second requests. OTLP export is optional; no paid monitoring
service is required for initial operation.

## Backups and recovery

Restic encrypts daily database exports into a separate S3-compatible bucket,
with another export before releases. Retention keeps 7 daily, 4 weekly and
3 monthly snapshots. A weekly job downloads and restores a snapshot in a
network-isolated disposable PostgreSQL container; the first release checks too.

Keep the encryption password and provider recovery details outside the VPS.
Backups contain the database, not server credentials. Daily logical backups mean
up to a day's data loss after host failure; continuous point-in-time recovery
is not configured. Provider snapshots are an additional copy.

`sudo retki-backup` runs a backup and `sudo retki-restore-check` verifies recovery.
On a fresh replacement host, `retki-restore-database` refuses deployed/running or
nonempty targets and restores application ownership in one transaction.
Follow the deployment guide rather than restoring over a live database.
Never use production Compose `down -v`: it deletes persistent volumes.

## Monitoring and performance

Set `PUBLIC_BASE_URL` and enable GitHub workflow failure notifications. The hourly
Uptime workflow checks public health/latency; with deployment enabled it also
checks release readiness, disk/memory, backup age (36 hours) and restore age
(8 days). Schedules can run late; this is not instant paging.

Capacity checks fail below 10% free disk or 1 GiB free, or below 128 MiB available
memory. Review CPU, memory, disk, restarts, database pool waits, provider latency,
5xx errors and login delivery as traffic grows. The app starts with a
10-connection pool and five-second statement timeout.

For slow requests, identify the affected endpoint/provider using request IDs.
Check pool wait and query plans on sanitized representative data before buying
capacity. Use `EXPLAIN (ANALYZE, BUFFERS)` on a safe copy; it executes the query.
See [database performance](database-performance.md) for known limits.

After a release, run:

```sh
go run ./cmd/checkrelease -url https://YOUR_DOMAIN
```

It checks liveness, database/Redis readiness and bounded public-read latency.
For a missing-meetup-coordinate backfill, first run
`go run ./cmd/backfillcoordinates --limit 500`; apply only after reviewing the
candidate count with `--apply --confirm BACKFILL_MEETING_COORDINATES`.

## Before launch

- Verify real VPS SSH/firewall behavior, DNS, HTTPS and domain token restrictions.
- Test login email, account isolation, route editing/import/export and mobile UI.
- Verify routing and gravel matching on known trails with a production-permitted
  endpoint. Community routing capacity is not included in the VPS.
- Verify off-server backup upload and a downloaded restore; rehearse a complete
  replacement-host recovery before treating disaster recovery as proven.
- Measure latency and memory on the actual host. Local benchmarks do not establish
  production capacity.
- Set billing alerts for VPS, DNS/domain, backup storage, maps, email and routing.
  CI, artifacts and registry usage must also fit your account's allowances.

Local checks have covered image startup, migrations through 30, restricted DB
permissions, backup/restore ownership, private ports, header spoof rejection,
release failure handling and capacity guards. These do not replace the hosted
acceptance steps above.
