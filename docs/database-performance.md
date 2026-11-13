# Database and dependency performance policy

The migration files in `internal/migrations` define the current schema. Accounts,
sessions and routes live in PostgreSQL, alongside Strava connections, sync jobs,
source identities, events, temporary catalogue entries and quota/worker leases.
The schema uses PostgreSQL's built-in `gen_random_uuid()` and does not require
additional extensions.

## Query limits and pagination

Library and route-page reads are scoped to their owner (`owner_id`) or to a
published slug, and exclude soft-deleted rows. Import identity checks deliberately
include deleted routes so syncing does not recreate a removed copy.

- The library returns 12 routes per page. A count and the page rows use one
  repeatable-read snapshot, allowing consistent total pages and clamping after
  deletions. Pages use `OFFSET`; input is capped at page 10,000. Sorts come from
  fixed SQL (newest, name, distance, climbing) and are never interpolated from
  input.
- Library rows load metadata only: no geometry, waypoints or variant documents.
  A stored generated `variant_count` avoids JSON extraction just to show a
  badge. Thumbnails load geometry separately through `/routes/{id}/preview.svg`
  with an ETag.
- Single-route reads (`/routes/{id}`, `/r/{slug}`) load one full row.

Indexes:

| Index | Serves |
| --- | --- |
| `(owner_id, created_at DESC, id DESC) WHERE deleted_at IS NULL` | Newest-first library |
| `(owner_id, lower(name), id) WHERE deleted_at IS NULL` | Name sort |
| `UNIQUE (owner_id, creation_key)` | Idempotent first save |
| `UNIQUE (lower(slug)) WHERE deleted_at IS NULL AND slug IS NOT NULL` | Public lookup and slug uniqueness |

## Text search

Library search is a case-insensitive substring match on the route name
(`strpos(lower(name), lower($q)) > 0`, equivalent to `ILIKE '%q%'` without
wildcard escaping). It runs inside one owner's routes, so it scans at most that
user's library. Add a trigram index only if libraries grow into the thousands.

## Revisions and publishing

A trigger bumps `revision` only when route content changes (name, ride type,
geometry, waypoints, annotations, variants or metrics). Publishing and
deleting leave the revision alone, so an open builder tab can keep saving.

Slugs are `slug(name)-xxxxxx` (6 random base32 characters), assigned at first
publish and kept on unpublish so a re-published route keeps its link. A rare
unique-index collision is retried up to five times.

## Timeouts and retries

Application PostgreSQL sessions set a five-second `statement_timeout`. HTTP,
routing, Redis readiness, telemetry shutdown and graceful server shutdown also
have explicit deadlines. Each Go process allows at most four concurrent routing requests. Strava imports
use separate globally leased worker slots (two by default), with 40-second
operation deadlines and 90-second leases. LISTEN uses one extra connection per
process outside the configured pool.

Retries are intentionally narrow:

- BRouter GET requests retry once for network failures, HTTP 429, 502, 503 and
  504, with a short delay and bounded `Retry-After` handling.
- The Redis client performs its own bounded command retries.
- Login-code email is not retried automatically, because the provider may have
  accepted a request before the connection failed, which would send duplicate codes.
- Strava job attempts retry temporary failures with capped backoff and jitter.
  The batch waits during backoff instead of sending requests for untouched items.
  Quota exhaustion waits for the shared reset; permission and invalid-file errors
  do not retry automatically. See [Strava](strava.md).
- Database writes are not blindly retried. The first save of a route is
  idempotent through its `creationKey`; later saves use revision checks.

## Rate limits

Routing (`/api/routes/snap`) and surface checks (`/api/routes/surface`) work
anonymously. Signed-in requests are limited per user (`routing:user`,
`surface:user`) and anonymous ones per client IP (`routing:ip`, `surface:ip`).
The client IP comes from `CF-Connecting-IP` only when `TRUST_PROXY_HEADERS=true`.
Without Redis these endpoints answer 503. Route saves, public route reads and
GPX downloads also have shared Redis rate limits applied before full document
work. Login emails have atomic application-wide UTC hour/day attempt budgets.
See [the limits guide](scaling-and-cookies.md#limits-currently-enforced).

## Sync queries and retention

Sync state reads only the signed-in owner's jobs and aggregate counts; it does
not download route geometry. State snapshots return at most 30 recent/unread jobs.
Catalogue and item-detail responses contain 20 rows per page. Selection is stored
as source IDs, not rendered rows. Discovery is capped at 500 provider pages.

A partial unique index permits one unfinished batch per owner/provider/account.
Claims use short transactions with `FOR UPDATE SKIP LOCKED`; attempt tokens fence
late commits. Source identity is unique on owner, provider, account and source ID.
No database lock or connection is held during a GPX download.

The temporary catalogue is not served after its five-minute expiry. Minute
maintenance deletes expired metadata, events older than seven days and finished
jobs/items older than 30 days. Source identities remain with saved/soft-deleted
routes. Provider retention and publication requirements remain an open release
concern; see [Strava](strava.md#retention-and-provider-review).

Strava allowances are application-wide, separate from Redis abuse limits. All v3
API reads reserve capacity against overall/read short and daily windows in the
same database before sending requests. See the [Strava reference](strava.md).
