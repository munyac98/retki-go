# Mapper parity inventory

Reference: `the-mapper` commit `cfc4165358bfaef2b57c5681c3500b48bd47dd22`.
The previous Go editor implemented a small subset. The replacement uses the
actual engine, renderer and editor components; see [integration](../web/mapper/README.md).
Retki keeps its full-map layout, floating left editing drawer, compact map
controls and full-width bottom elevation profile. Collapsible settings groups
organize the reused controls; the UI shell does not change the saved graph.

| Area | Previous Go editor | Reused editor |
| --- | --- | --- |
| Route alternatives | Independent geometry snapshots | Shared segment network, copy lineage, split/rejoin branch drawing, branch assignment/removal |
| Route history | Local snapshots per route | Mapper command/patch history, grouped edits, undo/redo |
| Routing | Recalculate entire path | Cached legs; recalculate changed legs or a selected leg |
| Missing trails | Roads-only drawing | Routed and manual drawing; explicit manual connection after routing failure |
| GPX | Separate upload/edit workflow | In-editor import/export and geometry lock/unlock |
| Sections | Fixed effort presets, distance offsets | Custom annotation types, anchored section ranges, boundary dragging, style editing, linked/active edit scope |
| Markers | Regroup/water/caution | Café, food, water, repair, toilets, lodging, parking, first aid, viewpoints, photos, hazards and regroup with structured fields |
| Variant annotations | Independent copy only | Marker/section assignment across variants |
| Line styles | Fixed gradients and basic patterns | Custom gradient stops, repeats, route-wide animation, one active-variant appearance editor and map labels; texture reserved for detected surfaces |
| Map interactions | Several manually ported interactions | Mapper target selection, contextual actions, line/waypoint/marker/boundary dragging and visibility controls |
| Search | First result only | Result selection and current location, adapted to Mapbox |
| Public preview | Reduced annotation/style format | Same mapper renderer and complete saved document |
| Surface analysis | Explicit Go check | Authorized Go analysis, geometry-bound span facts, bounded background checks for routed geometry and explicit retry; manual lines remain unknown |
| Deployment | Embedded static assets | Embedded generated assets; no additional runtime or service |

The following remain separate work, not claims of parity:

- Touch line, marker and section-boundary dragging still need dedicated support
  in the shared renderer. Waypoint touch selection/dragging has been adapted.
- Uploaded marker/pattern images and route sprites: the playground holds images
  in memory; production needs durable storage, validation and asset lifecycle.
- The unused integration-lab provider/sprite controls were removed; provider selection is configuration, not a rider
  control. Retki keeps routing tokens and provider configuration on the server.
- Provider-generated routing suggestions depend on provider support. The current
  Go snap API returns one route; manually drawn/copy variants and branches do not
  depend on those suggestions.
- Strava route import requires OAuth/route API integration. The mapper's Strava
  section component stores a segment link only; it is not account import.

Surface coverage is limited by provider map data. Surface checks now use OSM tags from the configured BRouter routing service, with optional approved Valhalla matching. Checks explicitly send route coordinates to that service; unmatched and missing coverage remain unknown.

See the [competitive audit](route-builder-competitive-audit.md) for the dated research inventory; use the [current guide](route-builder.md) and [roadmap](route-builder-roadmap.md) for current behavior and priorities.
