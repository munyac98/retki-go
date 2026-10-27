# The Mapper integration

The route builder uses the source of `the-mapper` at commit
`cfc4165358bfaef2b57c5681c3500b48bd47dd22`, copied from the sibling project.
`upstream/packages` contains its engine, React bindings, Mapbox/shared renderer,
renderer registries, and GPX adapter. `upstream/editor` contains its editor UI.
This is a source snapshot, so checkout and deployment never need that sibling.

The editor and every public route preview use the same Mapbox renderer. Shared
modules have explicit responsibilities:

- `route-document.ts`: converts stored geometry/variant paths to a mapper document and flattens a document for API/profile use. Complete saved graphs pass through intact. This is a storage boundary, not a second renderer.
- `route-renderer.ts`: common rendering defaults, directions and endpoint styling.
- `terrain-elevation.ts`: bounded, cancellable missing-height recovery used by both hosts.
- `surface-overlays.ts` and `surfaces.ts`: common surface facts, overlays and geometry-bound report validation.
- `host.ts`: authenticated Go endpoints, local recovery and atomic saving. Full graph data is retained alongside path snapshots required by the Go API and GPX export.
- `upstream/editor/RouteBuilder.tsx`: Retki's builder shell, route interactions and command wiring. The copied editor UI is now an application fork, rather than an unchanged upstream playground.
- `upstream/editor/useRouteBranch.ts`: branch drawing/routing/cancellation lifecycle.
- `SectionManager.tsx`: saved sections and type definitions beside the elevation profile. `upstream/editor/SectionSettings.tsx` supplies the single selected-section form and variant assignment.
- `preview.ts`: read-only public-page host, stop details, profile and in-place variant navigation.

The unused standalone builder/public renderer, integration-lab mode and provider/
sprite demo controls have been removed. `visuals/` contains shared, typed elevation,
nearest-distance inspection and surface-summary helpers; route drawing belongs to
the mapper. Reusable control styles live in `upstream/styles.css`; `retki.css`
contains the app layout and Retki-specific tools. Neither needs a sibling checkout.

Existing local routes remain editable without a database rewrite. Importing a
stored route never calls the routing provider just to convert its representation.
The Go service validates graph size, depth, coordinates, references and styles.

Build with Node 22+ (24 recommended):

```sh
npm ci --ignore-scripts
npm run build:mapper
make run
```

Generated JS/CSS under `internal/web/assets/mapper` is committed and embedded in
the Go binary, so production has no Node runtime or separate frontend service.
The page loads one Mapbox SDK; the bundle uses that existing SDK rather than
bundling another copy. No routing credentials or environment files belong here.

When updating the snapshot, compare the upstream commit, retain the adapters,
rebuild, and verify route reopening, shared branches, anchors, marker selection,
manual drawing, undo, styling, mobile layout, save and public preview/GPX. Use
mock routing responses for interaction checks to avoid provider costs.

Further adapter fixes: waypoint click/tap uses a movement threshold and emits
selection separately from mouse/touch dragging; alternate-branch start actions
are connected to the default route menu; legacy loops preserve a single loop
endpoint; SDK loading is awaited on public pages; shared elevation helpers are
bundled explicitly. Routing preferences and geometry-bound surface reports use
Retki extension data and remain scoped to their variant.

Retki keeps compact endpoint glyphs (start, finish and loop) and small via points; closed loops do not show a second finish at their last via point. The full-width elevation cursor uses SVG visibility attributes so hidden cursors do not leave an origin dot. Text assets are gzip-cached once at startup.

Variant styles are authoritative for both active and comparison rendering. The
engine snapshots style with each option, restores it on selection, and keeps
route/variant edits synchronized through undo and saving. Legacy comparison-only
styles are normalized when read. Empty gradients no longer hide solid comparison
lines. Active gradient animation waits through map style replacement before
updating paint. Animation checks must compare rendered pixels over time; an
animating map need not report itself idle between paint updates.
