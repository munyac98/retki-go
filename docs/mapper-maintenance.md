# Mapper maintenance

Current behavior belongs in the [route-builder guide](route-builder.md). This file
records the boundaries that keep those behaviors maintainable. The competitive
audit is historical research, not a test report or release checklist.

## Responsibilities

| Module | Responsibility |
| --- | --- |
| `web/mapper/host.ts` | Bootstrap editor, session and configured adapters |
| `route-session.ts` | Saved identity/revision, idempotent creation, one in-flight save, dirty snapshot and draft ownership |
| `route-document.ts`, `route-payload.ts` | Legacy read conversion, graph hydration/compaction and canonical write encoding |
| `route-providers.ts` | Authenticated routing, geocoding and surface adapters |
| `upstream/editor/RouteBuilder.tsx` | Builder layout, interactions and command wiring |
| `upstream/editor/route-context-actions.ts` | Context-menu actions and titles |
| `upstream/editor/route-overlays.ts` | Variant, branch, draft and surface overlay preparation |
| `upstream/editor/useRouteBranch.ts` | Branch drawing, routing and cancellation |
| `SectionManager.tsx`, `upstream/editor/SectionSettings.tsx` | Profile-side section list, definitions and selected-section controls |
| `upstream/packages/map-gl/src/map-gl-renderer.ts` | Map lifecycle, input, source updates and animation |
| `upstream/packages/map-gl/src/route-layers.ts` | Static source/layer installation; hover bindings install once per session |
| `upstream/packages/map-gl/src/route-geo-json.ts` | Geometry preparation and route-wide progress ranges |
| `upstream/packages/map-gl/src/route-images.ts` | Built-in direction/pattern rasterization |
| `visuals/` | Shared typed elevation analysis, profile DOM, terrain sampling and surface summaries |
| `preview.ts` | Public map/profile host, stop details and in-place variant navigation |
| `internal/routes/mapper_projection.go` | Validated graph to primary geometry, annotations, circuit totals and variant summaries |

The builder and renderer remain substantial components. These boundaries make
individual changes reviewable; they are not a claim that every component is small.
Use direct imports and typed interfaces. The removed `window.RetkiRouteVisuals`
global and a second public renderer must not return.

## Saved document contract

Modern builder writes send one mapper document. Version-2 storage envelopes retain
the shared graph and variant traversal/annotations without duplicate active-path
geometry or per-variant path snapshots. The server validates graph size, depth,
coordinates, references and styles, then derives primary geometry, metadata,
annotations and variant summaries. A generated variant-count column keeps list queries out of
large JSON graphs. Primary geometry columns remain read caches
for thumbnails and GPX exports. The browser hydrates the selected editing view.

Version-1 and geometry-only records remain readable and migrate on their next
builder save. There is no bulk rewrite. Metadata edits update the canonical name/
routing preference and projections together. Editing an uploaded GPX adopts the
builder format. Preserve reverse traversal, marker data, external references,
surface reports, circuit anchors and supplied zero elevations.

Graph validation does not replace authorization, revision checks or idempotency.
A rejected projection must not partially update the existing record.

Saved place-search results require permanent geocoding. Keep the explicit opt-in
off until account eligibility and pricing are confirmed. Provider transport errors
must not carry raw request URLs into logs or client responses.

## Save and recovery ownership

`RouteSession` owns the ID/revision and creation key. It captures the document
actually sent and prevents overlapping saves. Edits made during a pending save
stay dirty and move to the returned route identity; they are not falsely marked
saved. Failure to write local storage cannot negate a successful server save.

New-route drafts require explicit restoration. Opening an empty editor does not
overwrite a pending draft. Drafts from older revisions require a copy, including
after refresh. Baselines store ID/revision; old full-route baselines remain readable.
One tab must not delete another tab's different draft. Browser history and local
recovery are not server version history or collaborative editing.

## Rendering and performance

Gradient progress follows the full route across disconnected pieces. Comparison
variants/branches use continuous progress across their own pieces and the shared
animation clock. Gaps remain disconnected. Piece lengths are measured during
geometry preparation, outside animation frames. Connected routes retain one
layer; split routes use filtered layers sharing one source because the SDK's
line progress is feature-local. Static gradients use the same ranges.

Retki hides old decorative patterns while retaining stored data. Hidden patterns
must not regenerate raster tiles or schedule unused pattern animation. Surface
textures remain factual overlays. Appearance updates should avoid rebuilding
unchanged large geometry. Profile replacement destroys observers/listeners and
clears selection references. Keep bounded elevation/surface work, cancellation
and geometry-bound invalidation intact.

## Styles and documentation

`internal/web/assets/app.css` owns shared page/form primitives and console/public
layout. `route-library.css` loads only on the route library. The shared profile
styles are in `elevation-profile.css`. Mapper reusable controls belong in
`web/mapper/upstream/styles.css`; application layout belongs in `retki.css`.
Generated mapper assets are build output, not hand-editing targets.

Prefer editing an existing selector or primitive to appending a new override.
Keep one route appearance editor, profile-side sections and dedicated factual
climb/descent/surface controls. The generic route-review score, redundant paid
meeting-point thumbnail, segment-link form and unsupported provider-ranking UI
have been removed. Existing saved references remain readable.

Update the current guide for user-visible changes, this file for contracts, and
[launch readiness](launch-readiness.md) for evidence or hosted gates. Avoid
appending implementation history to the user guide.

## Focused verification

Run `npm run check:mapper` for strict TypeScript/unused-symbol checks, then build
embedded assets before the Go binary. CI checks both typing and committed output. Check save/reopen and failed saves,
stale drafts/conflicts, edits during saves, graph/variant/style round trips,
manual drawing, waypoint selection/dragging, branch rejoin, undo/redo, theme
restoration, public preview/GPX, surface invalidation and narrow screens.

Use synthetic geometry and stub provider responses for interaction checks.
Actual-SDK rendering checks can use a blank basemap and block provider data/
telemetry. Do not transmit private saved geometry for routine verification.
A real-phone/device pass and hosted capacity/backup checks remain release gates.

Gradient pieces must filter on the numeric `routePart` GeoJSON property. String
feature IDs can be dropped by the GL worker, which previously left only the white
casing visible. Check rendered colored pixels, not only paint expressions. Phone
checks cover compact toolbar/drawer bounds, touch input sizing, panel drag/minimize,
date disclosure pagination/history, saving and portrait/landscape widths.
