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
| Route summaries | 100 |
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
- Render repeatedly polls readiness while starting a release.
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

## Mapper adoption follow-ups

The editor now uses the mapper's cached leg planner: copying or selecting a
variant makes no routing request, and a tested split/shape/rejoin operation used
one request. The native shared segment graph is retained when saving. Static
text assets are compressed once at process startup and served from memory; the
editor bundle measured 489,899 bytes plain and 125,468 bytes over gzip (74% less).
Production still runs one Go service, without a Node runtime.

Appearance-only edits now reuse the route, hit-area and waypoint geometry sources.
Changing a route label or path still invalidates the relevant sources, and style
reloads rebuild them. A 10,000-point route was checked under 4× Chromium CPU
throttling: four color changes rendered in 44–57 ms with zero route/hit-source
rebuilds. Initial map/profile readiness took about five seconds in software WebGL;
this includes network/style startup and is not a real-device benchmark.

The public page now fetches only its selected full route. Date-picker fragment
requests continue to skip geometry. Earlier notes about loading six complete
routes are superseded by the integrated frontend changes.

A local bounded read check (40 discovery requests, concurrency four) recorded
p50 3 ms, p95 21 ms and zero failures on development data. Re-run against the
hosted release; these results do not establish global production capacity.

The public ride date picker now uses six rows plus one lookahead, keyset paging
on `(ride_date, start_time, id)` and an indexed opposite-direction `EXISTS` probe.
The existing partial `(ride_id, ride_date, start_time)` index narrows both scans;
ID resolves equal-time ties. There is no growing OFFSET or COUNT over the horizon.
A selected departure outside the page needs one indexed lookup under the same
authorized ride. Date-picker fragment requests skip all route geometry reads.
Calendar feed queries are unchanged.

## Measured optional-filter planning

A rolled-back 100,000-place fixture used the trigram index for selective text
search (0.97 ms) and the GiST earth-distance index for proximity (67.57 ms in a
dense 25 km test area). At 10,000 rows the planner reasonably chose a 7.45 ms
text scan; do not force indexes simply to make a checklist green.

The actual optional-filter query exposed a generic-plan hazard: a forced generic
prepared plan scanned 100,000 rows in 45.25 ms, while a parameter-aware plan used
the trigram index in 1.00 ms. Place count/page and ride discovery now use pgx's
`QueryExecModeCacheDescribe`: parameter types remain cached, but each execution
uses a fresh unnamed plan with its current filter values. Other queries retain
the normal prepared-statement cache. Values remain protocol parameters.

## Route metadata cleanup, 27 October 2026

Route-card variant counts now use a stored generated `variant_count` column
(migration 26). PostgreSQL updates it with every graph/legacy write. The list query
no longer evaluates JSON functions against the full, potentially TOASTed mapper
document merely to show a badge. Primary route geometry is still excluded from
metadata queries; previews load separately.

A rolled-back synthetic fixture with 100 routes and 346,118-byte JSON documents
compared 30 reads of 13 counts. JSON extraction took 422.2 ms total; the stored
column took 1.35 ms. This isolates the count projection, not end-to-end HTTP
latency or hosted capacity. Generated counts were checked after insert and update.
A separate browser check with 105 temporary routes verified 12-item pagination,
search beyond the first 100, inclusive distance ranges, sorting, retained filters,
last-page behavior and stable route links. Fixtures were removed.

Route assignment pickers now query the full authorized library in 12-item metadata
pages rather than filtering the initial 100 options. Assigned routes absent from
that initial list are loaded in one bounded batch metadata query. The consolidated Ride setup page uses these metadata batches for its agenda and
assignment pickers; the obsolete overview counter strip has been removed.
Date editing no longer queries unused legacy alternate-route IDs. A 105-route
browser fixture checked older selections, pagination, explicit saving, retry,
late-response isolation, native fallback and private access boundaries.

A final real-SDK check used 10,000 synthetic points under 4× Chromium CPU
throttling. Four solid-color edits reached the next render in 11–18 ms with zero
route/hit-source updates. Continuous split gradients, comparison progress, style
reload and geometry restoration also passed. This is local interaction evidence,
not a hosted capacity or real-phone guarantee.
