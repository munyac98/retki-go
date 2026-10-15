# Production operations

This runbook keeps the first production deployment small while defining when
to investigate or resize it. Render owns host patching, TLS termination, and
process replacement. The application owns readiness, query deadlines,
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

Public cache policy is intentionally narrow. Static assets cache for five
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

Render polls `/api/ready`, which checks PostgreSQL and Redis. `/api/health`
only confirms that the process is alive. Use readiness for deployment and
availability monitoring.

The free Key Value instance is disposable. Its loss resets rate-limit counters
but does not lose users, rides, routes, or places. PostgreSQL is the system of
record. Configure the backup/retention option appropriate to the production
plan, take an export before risky schema work, and test a restore periodically.

Render per-IP limits use the validated `CF-Connecting-IP` header when
`TRUST_PROXY_HEADERS=true`. Do not replace it with the leftmost
`X-Forwarded-For` value: Render appends to that header, so a caller can control
the first entry. If traffic is moved away from Render, verify the new edge
overwrites `CF-Connecting-IP` before enabling proxy trust.

For an incident:

1. preserve the first useful error, request ID, deploy ID, and start time;
2. stop an active rollout if errors are rising;
3. roll back application code when schema compatibility permits;
4. scale only when metrics show resource saturation;
5. rotate any credential suspected of exposure at its provider, update Render,
   and redeploy;
6. record the cause, impact window, and one concrete prevention action.

## Cost controls

- Keep one web instance until availability or measured load requires another.
- Keep Key Value on the free, non-persistent plan while it holds only rate
  limits.
- Use the 10% trace sample configured in the deployment guide; increase it only
  during a bounded investigation.
- Set Render workspace spend notifications and a pipeline spend limit.
- Review database storage monthly. Storage can be increased but not reduced.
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
Key Value outage remains a contained degradation instead of causing a web
service restart loop.

Routing design, provider benchmarks, caching, background import work, and the
self-hosting threshold are documented in
[`routing-architecture.md`](routing-architecture.md).
