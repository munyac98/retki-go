# Production operations

This runbook keeps the first production deployment small while defining when
to investigate or resize it. On the selected OVHcloud VPS, we own host patching and reboots; Caddy handles
TLS and Docker restarts processes. See [the deployment runbook](deploy-ovh.md). The application owns readiness, query deadlines,
structured logs, and optional OpenTelemetry export.

## Routine checks

Review these weekly at first and after every material traffic increase:

- p50 and p95 HTTP duration by route;
- 5xx count and readiness failures;
- PostgreSQL CPU, storage, active connections, and slow-query logs;
- web memory and restart count;
- login email delivery failures and rate-limit denials;
- BRouter latency and failure rate.
- Mapbox routing latency, error rate, fallback rate, and monthly request usage.

Start with one web instance and a 10-connection database pool. Investigate
queries and external calls before buying capacity. Add capacity when sustained
CPU or memory pressure remains after the expensive route is identified.

Suggested initial alerts are p95 HTTP latency above 750 ms for 10 minutes, 5xx
responses above 2% for 5 minutes, PostgreSQL CPU above 80% for 15 minutes,
database connections above 80% of the plan limit, and storage above 75%.
Adjust these thresholds after two weeks of real traffic establishes a baseline.

Public cache policy is intentionally narrow. Versioned static assets are immutable for a year; unversioned assets cache for five
minutes. The default discovery page, calendar pages, and complete public ride
pages cache in browsers for 30 seconds and at a shared edge for five minutes.
Search queries, coordinate searches, unlisted rides, incomplete route previews,
and all management responses use `no-store`. Purge or bypass the edge cache
when diagnosing stale public content.

## Slow-request response

1. Check whether one route, all routes, or only an external integration is slow.
2. Use the request and trace IDs in structured logs to locate the operation.
3. Check PostgreSQL pool wait time, active connections, and slow queries.
4. Run `EXPLAIN (ANALYZE, BUFFERS)` with sanitized representative parameters on
   a non-production copy of the data.
5. Check BRouter, Resend, LaunchDarkly, and OTLP latency when the database is
   healthy.
6. Roll back the application if the regression began with a release. Do not
   reverse a migration without a separately reviewed recovery plan.

The application logs requests that fail or exceed two seconds. PostgreSQL
statements stop after five seconds, so a bad query fails instead of occupying a
small database indefinitely.

## Availability and recovery

Deployment and uptime checks use `/api/ready`, which requires PostgreSQL and reports Redis degradation separately. `/api/health`
only confirms that the process is alive. Use readiness for deployment and
availability monitoring.

Redis rate-limit storage is disposable. Its loss resets rate-limit counters
but does not lose users, rides, routes, or places. PostgreSQL is the system of
record. Configure the backup/retention option appropriate to the production
plan, take an export before risky schema work, and test a restore periodically.

Per-IP limits use the validated `CF-Connecting-IP` header when
`TRUST_PROXY_HEADERS=true`. Caddy overwrites that header with the direct client address. The app port is
private; only Caddy reaches it. Recheck this boundary before adding a CDN or
another proxy. Never trust a caller-supplied forwarding header.

For an incident:

1. preserve the first useful error, request ID, deploy ID, and start time;
2. stop an active rollout if errors are rising;
3. roll back application code when schema compatibility permits;
4. scale only when metrics show resource saturation;
5. rotate any credential suspected of exposure at its provider, update the root-only server configuration,
   and redeploy;
6. record the cause, impact window, and one concrete prevention action.

## Cost controls

- Keep one web instance until availability or measured load requires another.
- Keep Redis small and non-persistent while it holds only rate limits.
- Use the 10% trace sample configured in the deployment guide; increase it only
  during a bounded investigation.
- Set VPS, object-storage, email and Mapbox spend notifications.
- Review database and Docker disk usage monthly; preserve rollback images.
- Remove optional LaunchDarkly and telemetry services when their operational
  value does not justify their cost.

## Meeting-point coordinate backfill

New and edited dates or repeats geocode an address only when both coordinates
are absent. To repair older rows, first inspect the bounded candidate count:

```sh
go run ./cmd/backfillcoordinates --limit 500
```

Then run the explicit write mode during a quiet period:

```sh
go run ./cmd/backfillcoordinates --apply --confirm BACKFILL_MEETING_COORDINATES --limit 500
```

Provide `DATABASE_URL` and either `MAPBOX_GEOCODING_TOKEN` or the server-only
`MAPBOX_ROUTING_TOKEN`. The command processes rows sequentially, caches repeated
addresses, never logs addresses or tokens, and leaves addresses it cannot
resolve unchanged. Repeat until the dry run reports zero candidates, while
watching Mapbox usage and command logs.

## Routing signals

When OTLP export is configured, the application records provider attempts,
latency, waypoint count, ride type, and a bounded outcome value. It never adds
coordinates, route geometry, provider URLs, access tokens, user IDs, or ride IDs
to metric attributes.

Start with three routing views:

- p50, p95, and p99 `retki.routing.duration` by provider;
- `retki.routing.requests` error and `no_route` rates by provider;
- Mapbox attempts per month, plus fallback attempts, to catch spend or provider
  quality changes before they surprise us.

Alert only after there is enough traffic to avoid noise. A practical initial
threshold is at least 20 attempts in 15 minutes and either a 20% unavailable
rate or p95 latency above five seconds. Canceled requests are expected while a
rider edits quickly and should not page anyone.

`/api/ready` returns a failure only when PostgreSQL is unavailable because the
application cannot serve correct pages without it. Redis health is included in
the response as `rateLimitStore`, but does not fail readiness: login, feedback,
and routing actions already fail closed when their rate limiter is unavailable,
while public reads can keep serving. Monitor that field separately so a cheap
Redis outage remains a contained degradation instead of causing a web
service restart loop.

Routing design, provider benchmarks, caching, background import work, and the
self-hosting threshold are documented in
[`routing-architecture.md`](routing-architecture.md).

## Executable release and uptime checks

Run `go run ./cmd/checkrelease -url https://YOUR_DOMAIN` after a release. It checks
liveness, database readiness and the rate-limit store, then performs a bounded
public-discovery latency check. Defaults are 20 reads, concurrency four, and a
750 ms p95 budget. It never authenticates, writes data or prints response bodies.
Use `-requests 4 -concurrency 1 -max-p95 2s` for a lightweight periodic check.

The optional Uptime workflow runs hourly only after the repository
variable `PUBLIC_BASE_URL` is set. Enable workflow-failure notifications and run
it manually once. Until a deployed URL, Git hosting and notification settings
exist, this configuration is not active monitoring. Routing metrics already
export bounded provider/outcome/latency attributes through optional OTLP.

## Backup and restore drill

`scripts/database-recovery.py` needs Python 3 and PostgreSQL client tools matching
the server major version, or `--container NAME` for an existing PostgreSQL Docker
container. It reads connection settings from `DATABASE_URL`; credentials are not
passed in command arguments or printed. Backups are created exclusively with
permissions 0600 and never overwrite an existing file.

```sh
python3 scripts/database-recovery.py backup /PRIVATE_PATH/retki.dump
# Point DATABASE_URL at a disposable restore server before the drill.
python3 scripts/database-recovery.py restore-check /PRIVATE_PATH/retki.dump --database retki_restore_drill
```

Restore checks refuse existing databases and names outside `retki_restore_*`.
They restore in one transaction, check the public schema and migration version,
and remove only the temporary database they created. Use a restricted local or
staging server; this command never replaces the application database.

A local pre-migration backup (about 1.2 MB) successfully restored 16 public tables
at schema version 22 before revision migrations were applied. A second backup/restore drill passed at schema version 24, including revision and creation-key constraints. Retention, encrypted
off-host storage, scheduling and a restore drill for the hosted production database
still need configuring on the deployment platform. A local dump alone is not a
production backup policy. Never commit database archives or credentials.
