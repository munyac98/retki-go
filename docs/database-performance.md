# Database and dependency performance policy

## Audit result

The October 2026 query review covered every PostgreSQL call in `internal/auth`,
`internal/feedback`, `internal/places`, `internal/rides`, and `internal/routes`.
All application values are passed as query parameters. There is no SQL built
from user input.

| Area | Finding | Resolution |
| --- | --- | --- |
| Discovery text search | Place-only search and unescaped wildcard input | Search both rides and places, escape `%`, `_`, and backslash, and add partial trigram indexes |
| Place pagination | Pages could scan to offset 10,000 | Use 24 rows per page and reject offsets above 2,400 |
| Proximity | The location control did not filter results | Validate coordinates/radius and use indexed bounding-box plus exact distance filtering |
| Route lists | Loaded route geometry even though the list did not render it | Fetch geometry only for preview, edit, and download |
| Management lists | Several queries had no row ceiling | Add explicit limits based on expected per-owner and per-ride cardinality |
| Public ride dates | Potential N+1 lookup for the next occurrence | Keep the single lateral lookup backed by the ride-date index |
| External routing | A transient failure immediately failed the request | Retry one safe GET for network errors, 429, 502, 503, and 504 |

The remaining scaling boundary is deliberate: public rides are capped at 30
and management screens use safety caps rather than full pagination. Add cursor
pagination before the product needs to expose more records than those limits.
The places directory can use its current numbered pagination through 2,400
records; beyond that threshold it should also move to a cursor.

## Query limits and pagination

Every user-facing collection is bounded:

| Collection | Limit |
| --- | ---: |
| Cycling places | 24 per page, configurable up to 50 |
| Place page depth | maximum offset 2,400 |
| Public rides | 30 |
| Public dates on a ride | 100 |
| Public calendar | 500 per week |
| Managed rides | 200 |
| Managed dates | 500 |
| Route summaries | 100 |
| Managers and pending invites | 200 each |
| Feedback inbox | 200 |

Places use numbered pagination because the UI displays an exact result count
and the directory is expected to remain modest. The offset ceiling prevents
unbounded scans. Replace it with cursor pagination before intentionally growing
past 2,400 searchable places. Other screens use explicit safety caps because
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

Place proximity search accepts a valid latitude/longitude pair and a radius
from 1 to 100 km. The browser rounds current coordinates to four decimal places
before submitting them. PostgreSQL uses `cube` and `earthdistance` with a
partial GiST expression index:

1. `earth_box` performs an index-assisted bounding-box candidate lookup.
2. `earth_distance` removes bounding-box false positives.
3. Results are ordered by exact spherical distance, then name and ID for stable
   pagination.

Rides currently have a city but no canonical coordinate, so enabling location
mode returns cycling places only. Add a ride location column and GiST index
before including rides in proximity results.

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
manager membership, public ride/date ordering, route attachment, feedback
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
