# Architecture

Retki runs as one Go web process with PostgreSQL and Redis. It serves HTML and
embedded browser assets; Node is a build tool, not a production service.

## Application

| Area | Location |
| --- | --- |
| HTTP handlers and middleware | `internal/web` |
| Server-rendered HTML | `internal/web/pages/*.templ` |
| Accounts and passwordless email login | `internal/auth` |
| Rides, dates and recurring schedules | `internal/rides` |
| Route storage, providers and GPX | `internal/routes` |
| Places and discovery | `internal/places` |
| Database changes | `internal/migrations` |
| Interactive map | `web/mapper` |

Handlers call domain services; PostgreSQL adapters enforce ownership and
soft-delete predicates. Ride owners and platform administrators manage rides.
A date selects one saved route; alternatives belong to that route as named
variants. Publication requires enough information for a rider to attend.

The HTTP server uses chi, templates use templ, database access uses pgx and
migrations use goose. Redis stores disposable rate limits; sessions and user
data live in PostgreSQL. Feature flags and OTLP telemetry are optional.

## Shared map implementation

Builder and public preview reuse The Mapper's engine and renderer. Keep one
rendering implementation and shared elevation/surface analysis.

| Module | Responsibility |
| --- | --- |
| `web/mapper/host.ts` | Editor bootstrap and adapters |
| `route-session.ts` | Saved identity/revision, pending save and draft ownership |
| `route-document.ts`, `route-payload.ts` | Read conversion and canonical writes |
| `route-providers.ts` | Authenticated routing, geocoding and surface adapters |
| `upstream/editor/RouteBuilder.tsx` | Editor interactions and layout |
| `upstream/packages/map-gl/src` | Map lifecycle, geometry and layers |
| `visuals/` | Shared elevation analysis, profile and surface summaries |
| `preview.ts` | Public map and in-place variant selection |
| `internal/routes/mapper_projection.go` | Validated graph projections and totals |

Version-2 saved documents retain a shared graph and variant annotations without
duplicating active geometry. The server validates sizes, coordinates, references
and styles, then derives geometry and summary projections. Version-1 and
geometry-only records remain readable and convert on their next builder save.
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

The configurable Go adapter uses BRouter by default. Mapbox Directions is an
optional road-routing provider. BRouter can supply heights and OSM surface tags;
Mapbox does not provide a dedicated gravel profile. Production endpoint terms
and capacity must be confirmed before launch.

Changed legs are recalculated; unchanged geometry, elevation and tagged edges
are reused with bounded caches. Appearance changes should not rebuild unchanged
geometry. Keep cancellation and geometry-keyed invalidation so late responses
cannot overwrite undo or a newly selected variant. Unknown surface evidence
must not overwrite explicit tags or become assumed pavement. Nearby paths are
not evidence that a route uses the same surface.

To compare providers on public fixtures:

```sh
go run ./cmd/routebench -provider brouter
# With MAPBOX_ROUTING_TOKEN configured:
go run ./cmd/routebench -provider both
```

Fixtures live in `cmd/routebench/testdata/cases.json`. The command sends those
public coordinates to the selected providers, so run it deliberately. It reports
outcomes, latency and surface totals without logging tokens, URLs or geometry.
It cannot establish route safety, provider permission or global coverage.

## Current limits

No paid marketplace, race platform, guided AI planner or Strava route import is
implemented. Avoid adding workers, an event bus or a self-hosted global router
until measured workloads need them. See [performance](database-performance.md)
for query limits and [operations](operations.md) for release acceptance.
