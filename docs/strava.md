# Strava

Signed-in users connect Strava at `/settings/connections` and import their own
cycling routes at `/settings/strava/routes`. Imports preserve existing Retki edits
and variants. Retki does not upload planned routes to Strava; GPX export remains
available for each variant.

## Setup

Register a Strava application, then set these in the server environment:

```dotenv
STRAVA_CLIENT_ID=<client ID>
STRAVA_CLIENT_SECRET=<client secret>
STRAVA_REDIRECT_URL=http://localhost:3001/settings/strava/callback
STRAVA_TOKEN_ENCRYPTION_KEY=<output of openssl rand -base64 32>
```

Use your HTTPS callback URL for deployment. The server accepts HTTP callbacks
only on localhost/loopback. Keep secrets out of Git, and keep the encryption key
stable and backed up separately from PostgreSQL.

Run `make migrate`, restart Go, sign in and connect Strava. Allow `read_all` access
for private routes. An older connection without that scope needs reconnection.
Partial or invalid configuration fails startup; unset configuration leaves the
integration unavailable. Developer-account access/capacity is managed by Strava.

## Import controls

The screen displays 20 rows per page and keeps selection across pages. Search
covers the server's temporary catalogue, not just visible rows. **Refresh list**
starts background discovery; incomplete or expired search results are labelled.
Only cycling routes created by the connected athlete are listed or discovered for
Import all. Saved routes created by other athletes are excluded.

**Import selected** persists the chosen IDs. **Import all** scans provider pages
on the server, checkpoints discovery and fixes the candidate set when it finishes.
The scan is capped at 500 pages / 10,000 IDs. It is not an atomic snapshot if the
Strava account changes while scanning.

One unfinished batch is allowed per connected account. Duplicate submissions
return it; a different selection returns a conflict rather than replacing it.
Leaving the page does not cancel work. Restarted servers recover expired leases.

- **Cancel remaining** stops new items; the current request may finish.
- **Resume** requeues cancelled/interrupted work after checking the connection.
- **Retry failed** targets one failed route or all failures. Successful items stay
  completed. Failure details retain the reason and attempt count.

GPX must contain one continuous route/track with 2–10,000 points and be at most
8 MiB. Invalid files are rejected, not silently simplified or joined. Downloads
are revalidated against the connected athlete before saving.

## Jobs and consistency

`internal/strava` runs bounded worker goroutines, a maintenance loop and one
PostgreSQL listener inside the Go process. Run all pending migrations; migration
38 invalidates catalogue metadata created before ownership filtering.

PostgreSQL stores jobs, items, retry times, source identities, quotas and progress
events. Each attempt has a 90-second fenced lease and a 40-second operation
deadline. Shared worker-slot leases bound concurrency across instances; accounts
get turns by oldest last-worked time. Downloads hold no database locks/connections.

Route creation, source association, item outcome and progress event commit in one
transaction. A crash cannot leave a saved route without its recorded outcome.
Jobs record the application, owner, athlete and connection generation. Reconnect
and disconnect invalidate in-flight attempts transactionally. Resume requires the
same athlete and current permissions.

`route_sources` keeps provider, original account and original route ID alongside
the Retki UUID. Source IDs are strings at the JSON boundary to retain 64-bit
precision, and the import screen links to the original Strava route. Existing
stable-key imports are associated without downloading again. Deleted imports are
skipped rather than recreated.

Older random-key imports are reused only on an exact owner/name/ride-type/geometry
match. This preserves edits, variants and public links on that matched record.
Renamed or otherwise changed legacy copies can require manual review because the
old importer did not store their source IDs.

## Quotas and retries

All v3 API reads—including lists, status checks and GPX exports—reserve capacity
from one application budget in PostgreSQL before sending. Overall/read short and
daily allowances are tracked separately. Headers reconcile the actual limits and
usage. Old responses cannot reduce usage; missing headers do not imply unlimited
capacity. OAuth token/revocation calls remain separate from those v3 budgets.

A 429 blocks the shared budget until its reset/retry time. Jobs wait in the
database rather than repeatedly sending requests. The screen shows a waiting
reason and resume time when work is delayed. Shared allowance counters stay
server-side and are available through monitoring. Short windows reset at
quarter-hours, daily windows at midnight UTC, with a two-second safety margin.

Bootstrap configuration (actual response limits take over once reported):

```dotenv
STRAVA_SYNC_WORKERS=2
STRAVA_SYNC_MAX_ATTEMPTS=5
STRAVA_INTERACTIVE_RESERVE=5
STRAVA_OVERALL_SHORT_LIMIT=200
STRAVA_OVERALL_DAILY_LIMIT=2000
STRAVA_READ_SHORT_LIMIT=100
STRAVA_READ_DAILY_LIMIT=1000
```

Use the same worker count across instances (1–8). Temporary provider, network and
database failures use capped exponential backoff with jitter. The batch honours
backoff before starting untouched items. Automatic attempts are bounded (1–10,
default five); quota/reconnection waits and shutdown cancellation do not consume
that allowance. Processing deadlines do. Permission, removed-route and invalid-
file failures do not retry automatically.

## Credentials and progress

Access/refresh tokens use AES-256-GCM with fresh nonces and user-bound authenticated
data. Tokens and OAuth codes never enter job payloads, events or browser snapshots.
OAuth state is hashed, expires after ten minutes and is bound to the signed-in
user and an HttpOnly, SameSite=Lax cookie. Token refresh, reconnect and disconnect
are coordinated across processes with a per-user transaction lock.

Disconnect revokes remotely before deleting the local connection. If revocation
fails, the connection remains so it can be retried. Changing/loss of the encryption
key requires migration with the old key or reconnecting accounts; rotation is not
automatic. Subscription status is optional metadata, not import authorization.

LISTEN/NOTIFY wakes only the affected user's SSE subscribers. Snapshots and
per-job versions recover missed notifications. Streams have bounded writes,
25-second lifetimes and reconnect to recheck authentication. Per process, stream
counts are capped at five per user and 500 total. One aggregate completion notice
appears across signed-in pages; its dismissal is persisted.

Owned job history is available at `/api/strava/jobs/{id}/events?after={version}`.
It returns a current snapshot and bounded, ordered events. UUID knowledge does
not bypass ownership checks.

## Retention and provider review

Catalogue names/metrics expire after five minutes and stop being served immediately.
Minute maintenance deletes expired catalogue entries, events older than seven days
and finished job/item history older than 30 days. Raw GPX is not stored in jobs.
Source identity stays with saved and soft-deleted routes. Disconnect clears the
connection/catalogue and pauses work; it does not delete imported Retki copies.

Long-term retention, edited copies, publication and deletion after disconnect still
need a production provider-policy review. These storage boundaries do not by
themselves establish permission. See [Strava's API policy](https://www.strava.com/legal/api_policy).

## Operating and testing

Use a direct PostgreSQL connection or Supabase's **session pooler**. Transaction
pooling cannot retain the LISTEN subscription. See [deployment](deploy.md).
Budget **one extra database connection per process** for LISTEN, in addition to
`DATABASE_MAX_CONNS`. For a crash, allow up to 90 seconds for lease recovery. During
an outage, retry times should advance and attempts stop at the configured cap.

OTLP metrics: `retki.sync.attempts`, `retki.sync.duration`,
`retki.sync.oldest_queued_seconds`, `retki.sync.items` and
`retki.strava.quota_remaining`. Structured logs include job/source IDs, stage,
attempt, HTTP status, duration and safe error code. They exclude route names,
coordinates, credentials, raw GPX and unrestricted provider bodies.

Configure the monitoring destination and alert delivery using
[operations](operations.md), with rules for stuck queues, repeated service failures
and listener/maintenance errors. Distinguish normal quota/reconnection waits from an unavailable worker.

`make test-db` covers persistence, concurrency, leases, rollback, retries, quota
reservations, discovery, owner isolation and SSE using fake provider servers.
`npm run check:async` covers the browser job contract and progress reconciliation.
Before release, test real OAuth and a small controlled batch through the deployed
proxy, including navigation, restart recovery and retries.

Provider references: [authentication](https://developers.strava.com/docs/authentication/),
[route API](https://developers.strava.com/docs/reference/#api-Routes),
[rate limits](https://developers.strava.com/docs/rate-limits/).
