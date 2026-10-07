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

Routing design, provider benchmarks, caching, background import work, and the
self-hosting threshold are documented in
[`routing-architecture.md`](routing-architecture.md).
