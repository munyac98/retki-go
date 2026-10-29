# Database and dependency performance policy

## Audit result

The October 2026 query review covered every PostgreSQL call in `internal/auth`,
`internal/feedback`, `internal/places`, `internal/rides`, and `internal/routes`.
All application values are passed as query parameters. There is no SQL built
from user input.

| Area | Finding | Resolution |
| --- | --- | --- |
| Discovery text search | Place-only search and unescaped wildcard input | Search both rides and places, escape `%`, `_`, and backslash, and add partial trigram indexes |
| Place pagination | Pages were unbounded | Use 24 rows per page and reject offsets above 10,000 |
| Proximity | Coordinate filtering used per-row trigonometry | Validate coordinates/radius and use indexed bounding-box plus exact distance filtering for places and scheduled ride meetups |
| Route lists | Loaded route geometry even though the list did not render it | Fetch geometry only for preview, edit, and download |
| Management lists | Several queries had no row ceiling | Add explicit limits based on expected per-owner and per-ride cardinality |
| Public ride dates | Potential N+1 lookup for the next occurrence | Keep the single lateral lookup backed by the ride-date index |
| External routing | A transient failure immediately failed the request | Retry one safe GET for network errors, 429, 502, 503, and 504 |

The remaining scaling boundary is deliberate: public rides are capped at 30
and management screens use safety caps rather than full pagination. Add cursor
pagination before the product needs to expose more records than those limits.
The places directory has a hard 10,000-row offset ceiling; move it to a cursor
well before normal traffic approaches that boundary.

## Query limits and pagination

Every user-facing collection is bounded:

| Collection | Limit |
| --- | ---: |
| Cycling places | 24 per page, configurable up to 50 |
| Place page depth | maximum offset 10,000 |
| Public rides | 30 |
| Ride points in one map viewport | 500 |
| Places in one map viewport | 500 |
| Public ride date picker | 6 per page, keyset pagination |
| Public calendar | 500 per week |
| Managed rides | 200 |
| Managed dates | 500 |
| Managed schedules and links | 200 each |
| Route library and assignment search | 12 per page |
| Feedback inbox | 200 |

Places use numbered pagination because the UI displays an exact result count
and the directory is expected to remain modest. The offset ceiling prevents
unbounded scans. Replace it with cursor pagination before intentionally growing
to thousands of searchable places. Other screens use explicit safety caps because
their expected cardinality is per organizer or per ride; add UI pagination
before increasing those caps.

Route-list queries return metadata and usage counts without loading route
geometry. Geometry is fetched only for preview, edit, or download operations.

## Text search

Ride search covers name, city, and description. Place search covers name, city,
and address. User `%`, `_`, and backslash characters are escaped so they remain
literal search characters instead of SQL pattern operators.

Both searches use partial `pg_trgm` GIN indexes containing only public, active
records. Normal directory ordering has matching partial B-tree indexes. Search
input is trimmed and limited to 100 characters. Search remains substring based;
ranking, typo tolerance, synonyms, and full-text language stemming are outside
the current product requirements. Revisit PostgreSQL full-text search before
adding those features rather than layering more `ILIKE` clauses onto this query.

## Coordinate search

Place and ride proximity search accepts a finite latitude/longitude pair and a
radius from 5 to 100 km, defaulting to 25 km. PostgreSQL uses `cube` and
`earthdistance` with partial GiST expression indexes:

1. `earth_box` performs an index-assisted bounding-box candidate lookup.
2. `earth_distance` removes bounding-box false positives.
3. Results are ordered by exact spherical distance, then name and ID for stable
   pagination.

Cycling places index their own coordinates. Rides use the coordinates of their
next matching scheduled date, backed by a partial GiST index on scheduled,
non-deleted ride dates with complete meetup coordinates. Searches still apply
an exact spherical-distance check after the bounding box removes distant rows.

The public map APIs query the visible rectangle directly and accept bounds that
cross the antimeridian. At zoom 8 and above they return at most 500 points with
exact `total` and `truncated` metadata. Wider views aggregate records into grid
clusters in PostgreSQL and return at most 500 cluster centroids. Ride requests
cover at most 93 days. Partial latitude/longitude indexes support viewport
scans, and responses are briefly cacheable by browsers and shared edge caches.
The page list remains independently bounded; “Search this area” replaces its
map and list data from these JSON responses without downloading another page.

## Timeouts and retries

Application PostgreSQL sessions set a five-second `statement_timeout`. HTTP,
routing, Redis readiness, telemetry shutdown, and graceful server shutdown also
have explicit deadlines.

Retries are intentionally narrow:

- BRouter GET requests retry once for network failures, HTTP 429, 502, 503, and
  504, with a short delay and bounded `Retry-After` handling.
- VPS deployment polls readiness and verifies the expected release and Redis.
- The Redis client performs its own bounded command retries.
- Login-code email is not retried automatically because the provider may have
  accepted a request before the connection failed, causing duplicate codes.
- Database writes and multi-statement transactions are not blindly retried.
  Retrying them safely requires operation-specific idempotency or serialization
  handling.

## Index and query review

Migrations provide indexes for session lookup, active login codes, ownership,
ride ownership, public ride/date ordering, route attachment, feedback
ordering, trigram search, and place proximity. Public ride discovery uses one
lateral indexed lookup for the next scheduled date instead of an N+1 query.

Before changing a production query:

1. preserve authorization and soft-delete predicates;
2. keep deterministic ordering by adding a unique tie-breaker;
3. bound rows and response payload size;
4. run `EXPLAIN (ANALYZE, BUFFERS)` on representative, sanitized data;
5. ensure the predicate and ordering match an index;
6. add indexes concurrently on populated tables;
7. check p95 latency, rows examined, temporary bytes, and pool saturation after
   deployment.

Place pages intentionally issue one count query and one data query to preserve
an exact total, including empty pages. If the directory becomes large enough
that counts are expensive, remove the exact count and switch to cursor-based
`has_more` pagination rather than caching a misleading total.

## Known limits and measurements

The management agenda still uses a 500-date oldest-first query. Replace it with
a bounded upcoming query and separate history before long histories hide useful
future dates. Public date keyset pagination and route-library paging are separate.

Route library/assignment queries search the authorized collection in 12-item
metadata pages. They do not load full route graphs. Assigned routes outside the
first page are loaded with a bounded metadata batch. A stored generated
`variant_count` avoids JSON extraction on large documents just to show a badge.
The public ride page loads only its selected full route; date-picker fragments
skip geometry.

A rolled-back 100,000-place fixture exposed a generic-plan hazard: selective
search took about 45 ms with the generic plan versus 1 ms with a parameter-aware
plan. Place count/page and ride discovery use pgx `QueryExecModeCacheDescribe`
so parameter types stay cached but each execution plans with current filters.
Values remain protocol parameters. Other queries retain prepared-plan caching.

On 100 synthetic routes with roughly 346 KB documents, 30 variant-count reads
took 422 ms using JSON extraction versus 1.35 ms using the stored column.
These are isolated local measurements, not end-to-end or hosted capacity claims.
Recheck plans and pool pressure on representative data as the application grows.
