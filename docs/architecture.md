# Architecture

Retki runs as one Go web process with PostgreSQL and Redis. It serves HTML and
embedded browser assets; Node is a build tool, not a production service.

## Application

| Area | Location |
| --- | --- |
| HTTP handlers and middleware | `internal/web` |
| Server-rendered HTML | `internal/web/pages/*.templ` |
| Accounts and passwordless email login | `internal/auth` |
| Route storage, providers and GPX | `internal/routes` |
| Strava OAuth, import jobs, quotas and notifications | `internal/strava` |
| Database changes | `internal/migrations` |
| Interactive map | `web/mapper` |

Handlers call domain services; PostgreSQL adapters enforce ownership and
soft-delete predicates. Each route belongs to one user; alternatives belong to
that route as named variants. The builder works anonymously, but saving,
the library and publishing need a session. A published route is readable by
anyone at `/r/{slug}`; everything else is visible only to its owner.

The HTTP server uses chi, templates use templ, database access uses pgx and
migrations use goose. Redis stores disposable rate limits; sessions and user
data live in PostgreSQL. OTLP telemetry is optional.

## Shared map implementation

Builder and public preview reuse The Mapper's engine and renderer. Keep one
rendering implementation and shared elevation/surface analysis.

| Module | Responsibility |
| --- | --- |
| `web/mapper/host.ts` | Editor bootstrap and adapters |
| `route-session.ts` | Saved identity/revision, pending save and draft ownership |
| `route-document.ts`, `route-payload.ts` | Read conversion and canonical writes |
| `route-providers.ts` | Routing, geocoding and surface adapters |
| `upstream/editor/RouteBuilder.tsx` | Editor interactions and layout |
| `upstream/packages/map-gl/src` | Map lifecycle, geometry and layers |
| `visuals/` | Shared elevation analysis, profile and surface summaries |
| `preview.ts` | Public route map (`/r/{slug}`) and in-place variant selection |
| `internal/routes/mapper_projection.go` | Validated graph projections and totals |

Version-2 saved documents retain a shared graph and variant annotations without
duplicating active geometry. The server validates sizes, coordinates, references
and styles, then derives geometry and summary projections. Geometry-only GPX
imports are converted to editable documents when opened.
Keep reverse traversal, markers, circuit anchors, surfaces and zero elevations.
Projection failure must not partially update a record.

`RouteSession` owns save identity, revision and creation idempotency. It prevents
concurrent saves; edits made during a pending save remain dirty. Failed browser
storage cannot negate a successful server save. New drafts require explicit
restoration, and one tab must not erase another tab's different draft.

Shared page styles live in `internal/web/assets/app.css`; profile styles in
`elevation-profile.css`; mapper controls in `web/mapper/upstream/styles.css`;
Retki-specific map layout in `web/mapper/retki.css`. Edit source, then rebuild the
committed mapper assets. Reuse existing primitives instead of appending overrides.

## Routing and surface data

BRouter calculates cycling directions, heights and OSM surface tags. Road routing
uses a bundled profile and rejects known prohibited access and unsuitable trails.
Mapbox supplies maps and address search. Mapbox Search supplies place results, with OpenStreetMap/Overpass as a fallback.
The current stop-search UI offers cafés/bakeries and restaurants/food. Open-Meteo
supplies forecasts. Provider calls go through server-side endpoints with short
caches and request limits; production provider terms and capacity still need review.

Changed legs are recalculated; unchanged geometry, elevation and tagged edges
are reused with bounded caches. Appearance changes should not rebuild unchanged
geometry. Keep cancellation and geometry-keyed invalidation so late responses
cannot overwrite undo or a newly selected variant. Unknown surface evidence
must not overwrite explicit tags or become assumed pavement. Nearby paths are
not evidence that a route uses the same surface.

## Strava imports

Imports run in the Go process using bounded worker goroutines. PostgreSQL stores
jobs, items, source identities, retry times, quota reservations and progress events.
Shared leases enforce concurrency across app instances. Workers release database
connections before route downloads, then commit the route, source association
and item outcome together.

One dedicated PostgreSQL LISTEN connection per process wakes the affected user's
SSE subscribers. Browsers read versioned snapshots, so missed notifications do
not lose progress. Quota waits and retries are scheduled in the database; leaving
the page does not cancel work. See [Strava](strava.md) for controls, configuration,
retention and failure handling.

## Feature flags

`internal/features.Flags` defines the deployment flags for crit/lap tools and
route sections. Both default off. Go resolves the flags at startup and sends one
public manifest to the builder and shared pages. Disabling a flag hides its
controls/overlays without deleting saved data. Flags are rollout settings, not
permissions. See [the builder guide](route-builder.md#feature-flags).

For operational limits, use [database performance](database-performance.md) and
[operations](operations.md).
