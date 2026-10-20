# Routing architecture

## Current decision

Production uses Mapbox Directions as the primary routing engine and BRouter as
an availability fallback. The application-facing `routes.Engine` interface
keeps the provider replaceable. Development continues to use BRouter by default
so contributors do not need a paid account or routing credential.

Mapbox accepts at most 25 coordinates in one Directions request. Retki accepts
up to 50 editor waypoints and splits them into overlapping requests. The chunks
run concurrently and are joined at their shared waypoint, so the provider limit
does not become a saved-route limit. GPX imports can contain up to 10,000
points because they do not call a routing provider.

Mapbox's cycling profile is the initial road profile. Gravel and mountain-bike
requests go directly to BRouter because Mapbox does not expose distinct surface
profiles. When Mapbox is unavailable or cannot find a road route, BRouter is
also the fallback. BRouter uses `fastbike` for road, `trekking` for gravel, and
`mtb` for mountain-bike requests. Mapbox Directions does not return elevation
samples, so the editor reports elevation as unavailable for a successful
Mapbox route instead of displaying a false zero. Elevation enrichment is
handled in the editor through bounded Mapbox terrain sampling when coverage is
available. Missing heights remain unavailable; zero is a valid sea-level height,
not a missing value. BRouter heights are accepted only when every returned point
has an elevation.

The current local trial uses `ROUTING_PROVIDER=brouter` in the ignored `.env`.
Restart the application after changing this setting. Map display and geocoding
still use Mapbox; the Render blueprint retains its existing production provider.
Set `ROUTING_PROVIDER=mapbox` and restart to compare road routes. Existing saved
geometry is preserved: add or move a waypoint, or explicitly recalculate a leg,
to exercise the newly selected provider. The public BRouter endpoint is a trial
service dependency, not a production capacity guarantee. Review route quality,
latency and availability before a launch provider decision.

## Quality gate

Provider choice must be based on routes, not a feature checklist. Maintain a
versioned benchmark containing representative routes from several continents:

- dense urban protected-lane routing;
- suburban road riding;
- long rural road routes;
- gravel roads with known surface transitions;
- mountain-bike trail systems;
- ferries, borders, seasonal access, and disconnected networks;
- steep terrain and avoid-hills cases.

Score each provider for illegal or dangerous segments, surface mistakes,
unnecessary climbing, distance, number of manual corrections, response time,
and failure rate. A route that is fast but sends a rider onto an unsafe road is
a failed result. Keep expected corridors and reviewer notes in the repository;
do not copy proprietary route geometry into the benchmark.

GraphHopper is the preferred future self-hosted candidate because its road,
racing-bike, and mountain-bike profiles can be tuned with custom models.
Self-hosting becomes useful when benchmark quality requires custom weighting or
when paid request volume costs more than the compute, storage, tile updates,
monitoring, and on-call work. Run a hosted GraphHopper bake-off before assuming
that operating it ourselves improves the routes.

## Performance roadmap

Keep route calculation synchronous because users need immediate map feedback.
An event bus would add latency to that path. Use asynchronous jobs for bulk
imports, elevation enrichment, map-data refreshes, and other work whose result
does not need to arrive in the initiating response.

The highest-value improvements, in order, are:

1. Keep the active provider duration, outcome, fallback, and waypoint metrics
   free of coordinates, identifiers, URLs, and access tokens.
2. Extend the active incremental editor path: appending a waypoint routes only
   the new leg; a later leg model can reroute only the adjacent legs after a
   drag or removal.
3. Encode stored geometry as an encoded polyline or PostGIS LineString instead
   of verbose JSON coordinate arrays; generate simplified display geometry by
   zoom level.
4. Put immutable assets and public map payloads behind an edge CDN. Keep login,
   management, and write traffic uncached.
5. Cache completed route legs only after the selected provider's contract
   explicitly permits it. Key a permitted cache by provider, profile,
   provider-data version, and rounded endpoints; keep it disposable and bounded.
6. Add regional routing workers only after telemetry shows cross-region routing
   latency materially affects editing. Keep PostgreSQL writes in one primary
   region until write latency or availability justifies a larger design.

The first low-risk layer is already active: the browser aborts superseded route
requests, cancellation propagates to the provider, and a stable draft routes
only its newly appended leg. Static assets, the default discovery page,
calendar pages, and public ride pages advertise short edge-cache lifetimes.
Search, coordinate discovery, unlisted rides, authenticated management, and
partial responses remain `no-store`.

Start background work with a PostgreSQL job table, `FOR UPDATE SKIP LOCKED`,
idempotency keys, bounded retries, and a small worker process. Kafka or a
separate message broker is unnecessary until job throughput or independent
consumers exceed what PostgreSQL can handle.

## Bulk route import

Strava's API classifies route geometry obtained through the API as Strava Data.
Its current policy limits retention and display, which conflicts with attaching
an imported route permanently to a group ride that other people can view.

The supported design should accept files supplied by the user:

1. multiple GPX or TCX files, or a ZIP from the user's own data export;
2. a bounded upload written to temporary storage;
3. an asynchronous import job with progress and partial-failure reporting;
4. streaming archive parsing with file-count, expanded-size, and coordinate
   limits to prevent ZIP bombs;
5. geometry validation, duplicate detection, and a preview/selection step;
6. explicit deletion of temporary files after completion.

Store a content fingerprint, original filename, source label, and import time.
Encrypt any future OAuth refresh token at the application layer and never log
tokens, authorization headers, full provider URLs, or route coordinates.

## References

- [Mapbox Directions API](https://docs.mapbox.com/api/navigation/directions/)
- [Mapbox pricing](https://www.mapbox.com/pricing)
- [BRouter](https://github.com/abrensch/brouter)
- [GraphHopper profiles](https://github.com/graphhopper/graphhopper/blob/master/docs/core/profiles.md)
- [Strava API Policy](https://www.strava.com/legal/api_policy)

## Reproducible provider comparison

Run `go run ./cmd/routebench -provider both` with `MAPBOX_ROUTING_TOKEN` in the
environment. Public fixtures are in `docs/routing-benchmarks.json`; the command
prints only case identifiers, outcomes, latency, distance, point counts and
surface totals. At most 16 cases and 50 stops per case are accepted. It does not
log credentials, URLs or geometry. Keep private rides out of benchmark fixtures.

The 2026-10-19 local run completed all five BRouter fixtures (Hamilton urban,
Dundas rural/trail, Berlin and Helsinki). Road calls took 173–917 ms for BRouter
and 82–237 ms for Mapbox; all four road fixtures succeeded. BRouter supplied
heights and OSM surface tags. Mapbox correctly reported its gravel profile as
unsupported. The trail fixture returned roughly 4.18 km gravel, 0.26 km compacted,
0.86 km dirt, 1.05 km paved and 0.35 km unknown. These are mapped estimates.

Keep the current production road/fallback configuration until route corridors
are manually reviewed. The benchmark proves interoperability and exposes data
coverage; it cannot establish traffic safety, cycling preference quality, global
availability or permission to load a community endpoint at production scale.
Before public launch, select an appropriate BRouter endpoint for gravel/surface
traffic or an approved matching service. Hosting the application on Render does
not provide that routing capacity automatically.
