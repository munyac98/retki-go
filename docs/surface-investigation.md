# Surface coverage and overlay investigation

20 October 2026. Investigated after reports of slow, intermittent gravel highlights in Dundas Valley.

## Problems found in Retki

- The routing response already included BRouter surface tags, but the browser ignored them and subsequently requested a full-route analysis. Automatic checks waited two seconds and had a 15-second cooldown, even when the evidence was already available.
- Surface display state was reset on routing-status and segment-array changes. Previously checked highlights vanished while an edited route waited for its next report; height-only updates could also invalidate in-flight work unnecessarily.
- The server combined overlapping cached reports by iterating a Go map. An unknown edge from a partial report could overwrite an explicitly tagged edge, making coverage depend on iteration order.

The builder now consumes native tags as each routed leg arrives. An exact-edge cache retains evidence on unchanged geometry, including after extending, undoing or reshaping other parts. It does not reuse old distance offsets on changed roads. Completely covered shapes assemble a valid, hashed report locally without another surface request. Reports still save through normal authorization and validation, and background enrichment does not add undo steps.

Display facts derive from the current geometry rather than being cleared when routing status changes. Cache merging preserves explicit tags over unknown entries. Browser evidence is private to the page, bounded to 40,000 directed edges, and checks source age against a 24-hour limit when assembling coverage. Moving the route does not classify unrelated edges by proximity.

## What the data showed

One synthetic public corridor in the Dundas Valley area was fetched once from BRouter and replayed locally. This was a diagnostic sample, **not the user's route or a survey of the entire valley**. Its roughly 4.88 km shape contained:

| Mapped classification | Approximate distance |
| --- | ---: |
| Paved | 3,497 m |
| Compacted | 658 m |
| Dirt | 327 m |
| Gravel | 73 m |
| Unknown | 323 m |

Retki's parser retained all these classifications. A trail is not necessarily tagged literally `gravel`; compacted and dirt are separate useful categories, and all three receive unpaved highlights. This sample does not establish the coverage of other trails. BRouter's [message aggregation implementation](https://github.com/abrensch/brouter/blob/master/brouter-core/src/main/java/btools/router/OsmTrack.java) was also checked against the parser's interpretation of consecutive way groups.

Missing surface tags remain unknown. For geometry imported or routed elsewhere, the existing fallback reconstructs a bounded BRouter candidate and conservatively matches close edges. It is not a full OSM trace-matching service and can leave coverage gaps, particularly with different shape segmentation or nearby trails. The fix does not loosen matching distances or label every path as gravel to conceal those gaps.

## Verification

Existing routing/surface checks passed. A temporary regression exercised overlapping known/unknown server reports 100 times without losing explicit gravel tags. The captured public response was checked for gravel, compacted and dirt coverage without further external requests.

A disposable browser route used the captured response and mocked subsequent routing. Highlights appeared with native routing, remained present through extension, recovered after a theme change, and survived actual save/reload with a valid server-stored surface report. No separate surface endpoint requests occurred in that check; no browser page errors were recorded. Temporary fixtures were archived. These checks establish the repaired behavior, not global provider quality or production latency.
