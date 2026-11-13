# The Mapper integration

The route builder uses the source of `the-mapper` at commit
`cfc4165358bfaef2b57c5681c3500b48bd47dd22`, copied from the sibling project.
`upstream/packages` contains its engine, React bindings, Mapbox/shared renderer,
renderer registries, and GPX adapter. `upstream/editor` contains its editor UI.
This is a source snapshot, so checkout and deployment never need that sibling.

The editor and every public route preview use the same Mapbox renderer. Shared
modules have explicit responsibilities:

- `route-document.ts`: defines the saved-route JSON types and hydrates canonical saved graphs and GPX geometry into the editor view. It also compacts the active view before persistence; geometry helpers serve profile and export adapters.
- `circuit-visuals.ts`: cached physical lap ranges shared by map, elevation profile and distance summaries. `map-circuits.ts` owns the repeat band, start/finish ring and lap badge; `route-circuits.css` is loaded by both page hosts.
- `range-highlight.ts`: selection-layer lifecycle, style reload recovery and camera framing shared by builder/public inspection.
- `route-renderer.ts`: common rendering defaults, directions and endpoint styling.
- `terrain-elevation.ts`: bounded, cancellable missing-height recovery used by both hosts.
- `surface-overlays.ts` and `surfaces.ts`: common surface facts, overlays and geometry-bound report validation.
- `host.ts`: small application bootstrap. `route-session.ts` owns save identity, revisions, idempotency and draft recovery; `route-payload.ts` encodes the canonical write; `route-providers.ts` constructs the authorized provider adapters.
- `visuals/`: typed elevation analysis, profile rendering, terrain sampling and surface summaries shared by editor and public preview.
- `upstream/editor/RouteBuilder.tsx`: Retki's builder shell, route interactions and command wiring. The copied editor UI is now an application fork, rather than an unchanged upstream playground.
- `upstream/editor/MapTools.tsx`: route/map menus, their local open state, focus/dismissal and clear confirmation. The builder supplies route commands and persistence callbacks.
- `upstream/editor/useRouteBranch.ts`: branch drawing/routing/cancellation lifecycle. `route-context-actions.ts` owns menu policy; `route-overlays.ts` prepares comparison, draft and surface overlays.
- `upstream/packages/map-gl/src/map-gl-renderer.ts`: map lifecycle and interactions. `route-layers.ts` installs layers; `route-geo-json.ts` prepares sources; `route-images.ts` owns built-in image rasterization.
- `SectionManager.tsx`: saved sections and type definitions beside the elevation profile. `upstream/editor/SectionSettings.tsx` supplies the single selected-section form and variant assignment.
- `preview.ts`: read-only public-page host, stop details, profile and in-place variant navigation.

The unused standalone builder/public renderer, integration-lab mode and provider/
sprite demo controls have been removed. `visuals/` contains shared, typed elevation,
nearest-distance inspection and surface-summary helpers; route drawing belongs to
the mapper. Reusable control styles live in `upstream/styles.css`; `retki.css`
contains the app layout and Retki-specific tools. Neither needs a sibling checkout.

Opening stored routes never calls the routing provider just to convert their representation.
The Go service validates graph size, depth, coordinates, references and styles.
Writes store the shared graph once and derive primary geometry/metadata and
variant summaries on the server. GPX geometry is adapted into an editable graph.
See [architecture](../../docs/architecture.md) for the storage contract.

Build with Node 24 (matching CI; the package minimum is Node 22):

```sh
npm ci --ignore-scripts
npm run check:mapper
npm run check:async
npm run check:history
npm run build:mapper
make run
```

`check:mapper` checks the entire editor, engine, shared renderer and public preview
with strict TypeScript and unused-symbol checks. CI runs it before rebuilding.
The Mapbox package is a development-only type dependency, pinned to the page's
SDK version. The shared `maplibre-gl` type imports resolve to that compatible SDK
surface in this application's tsconfig; Vite still resolves runtime `mapbox-gl`
to the one page-loaded SDK. No second map SDK enters the browser bundle.

Generated JS/CSS under `internal/web/assets/mapper` is committed and embedded in
the Go binary, so production has no Node runtime or separate frontend service.
The page loads one Mapbox SDK; the bundle uses that existing SDK rather than
bundling another copy. No routing credentials or environment files belong here.

When updating the snapshot, compare the upstream commit, retain the adapters,
rebuild, and verify route reopening, shared branches, anchors, marker selection,
manual drawing, undo, styling, mobile layout, save and public preview/GPX. Use
mock routing responses for interaction checks to avoid provider costs.

Crit/lap tools and route sections are controlled by the server's feature flags,
both off by default. Keep data conversion, lap totals and export independent of
UI visibility. See [the builder guide](../../docs/route-builder.md#feature-flags).
