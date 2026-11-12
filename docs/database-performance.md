# Database and dependency performance policy

The schema (`internal/migrations/00001_initial_schema.sql`) has four tables:
`users`, `sessions`, `login_codes` and `routes`. It needs no PostgreSQL
extensions beyond the built-in `gen_random_uuid()`.

## Query limits and pagination

Every route query is scoped to its owner (`owner_id`) or to a published slug,
and excludes soft-deleted rows.

- The library returns 12 routes per page and fetches one extra row to detect a
  next page. Pages use `OFFSET` and are capped at page 10,000. Sorts come from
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
have explicit deadlines. At most four routing requests run at once.

Retries are intentionally narrow:

- BRouter GET requests retry once for network failures, HTTP 429, 502, 503 and
  504, with a short delay and bounded `Retry-After` handling.
- The Redis client performs its own bounded command retries.
- Login-code email is not retried automatically, because the provider may have
  accepted a request before the connection failed, which would send duplicate codes.
- Database writes are not blindly retried. The first save of a route is
  idempotent through its `creationKey`; later saves use revision checks.

## Rate limits

Routing (`/api/routes/snap`) and surface checks (`/api/routes/surface`) work
anonymously. Signed-in requests are limited per user (`routing:user`,
`surface:user`) and anonymous ones per client IP (`routing:ip`, `surface:ip`).
The client IP comes from `CF-Connecting-IP` only when `TRUST_PROXY_HEADERS=true`.
Without Redis these endpoints answer 503.
