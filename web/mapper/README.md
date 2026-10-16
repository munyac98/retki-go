# The Mapper integration

The route builder uses the source of `the-mapper` at commit
`cfc4165358bfaef2b57c5681c3500b48bd47dd22`, copied from the sibling project.
`upstream/packages` contains its engine, React bindings, Mapbox/shared renderer,
renderer registries, and GPX adapter. `upstream/editor` contains its editor UI.
This is a source snapshot, so checkout and deployment never need that sibling.

Retki's `host.ts` adapts legacy saved routes, authenticated Go routing and surface
endpoints, route-scoped recovery, and atomic saving. The original full mapper
document is saved alongside backwards-compatible paths in `alternatives`;
branches, anchors, marker data and styles survive reopening. The Go service
validates document size, depth, coordinates, graph references, styles and limits.
`preview.ts` renders that same document for public previews; the Go GPX endpoint
uses the matching variant path. Existing routes remain editable without migration.

Upstream integration edits are confined to dependency injection in
`EditorPlayground.tsx`, disabling automatic surface checks, keeping initial saved
geometry without a routing request, changing search attribution, and restoring
renderer layers after map theme changes. Host layout slots and drawer-aware
fit padding retain Retki’s floating left drawer and full-map canvas.
`main.tsx` adds Retki save controls,
Mapbox themes, terrain and the bottom elevation profile. Provider swapping and
uploaded image/sprite assets from the playground's integration lab are not
exposed: they need product configuration and durable asset storage.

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
