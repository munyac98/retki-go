# Route builder: competitive audit and implementation backlog

See the [phased route-builder roadmap](route-builder-roadmap.md) for the delivery sequence, guided planning concept and remaining UX work.

Historical research snapshot: reviewed 17 October 2026. Implementation statuses below describe that baseline, not today's release checklist; use the [current guide](route-builder.md), [roadmap](route-builder-roadmap.md) and [launch gates](launch-readiness.md) for current status.

Reviewed 17 October 2026. Retki baseline: `1825bc0`, plus the elevation inspection slice described below. This is a broad product and engineering checklist, including small interactions, rather than a promise to implement every feature.

The immediate priority is reliable route editing. Retki already has a substantial engine, shared alternate branches, custom sections and markers. Its weakest areas are reliable data presentation, discoverability, route-quality evidence, navigation exports and production readiness of provider-dependent controls. Adding more settings before fixing those would compound the problem.

## What was checked

Competitor findings come from the official documentation linked below, not paid-account hands-on testing. Desktop planning is the main comparison; mobile navigation, subscriptions and regional coverage are called out separately. A missing mention in a help page does **not** establish that a competitor lacks a feature. Subscription packaging can change; no price or quota comparison is asserted here.

Retki findings come from the actual editor/engine, host adapters, Go routing providers, public preview and import/export code. “Available” means implemented, not that every interaction has received a fresh usability assessment. The browser checks for this change focus on route loading, drafts, elevation, themes and camera stability. Dedicated touch and device-export validation remain open.

Implementation evidence:

- [Editor integration](../web/mapper/main.tsx), [persistence/provider adapters](../web/mapper/host.ts), [editor controls](../web/mapper/upstream/editor/RouteBuilder.tsx), [profile-side section management](../web/mapper/SectionManager.tsx).
- [Renderer lifecycle](../web/mapper/upstream/packages/map-gl/src/map-gl-renderer.ts), [profile and terrain modules](../web/mapper/visuals/).
- [Mapbox adapter](../internal/routes/mapbox.go), [BRouter adapter](../internal/routes/brouter.go), [GPX package](../web/mapper/upstream/packages/gpx/src), [operating limits](route-builder.md).

## Which products to learn from

| Product | Documented reference strengths | What Retki should learn |
| --- | --- | --- |
| Strava | Popularity-aware planning, elevation/surface preferences, community imagery and personalized moving time. [S1](#s1) | Keep the main planning flow short; provide evidence for why a route was selected. Its private activity dataset cannot simply be reproduced. |
| Ride with GPS | Advanced selection, route tracing, multi-route editing, saved versions and contextual layers. Advanced tools require Premium. [R1](#r1) | A strong reference for serious editing, beyond Strava's simpler planning flow. |
| Komoot | Sport-specific planning, terrain breakdowns, difficulty and route alerts. [K1](#k1) | Explain what the rider will encounter, not only draw an attractive line. |
| Garmin Connect | Custom courses and automatic courses; popularity, directness, elevation and Free Flow choices. [G1](#g1) | Make the route useful on a bike computer. Device navigation is separate from browser planning. |
| cycle.travel | Direct legs, photographic inspection, linked elevation and printable instructions. [C1](#c1) | Let riders inspect doubtful roads and take a useful route away with them. |
| plotaroute | Several creation methods, suggested routes, collections and a broad editing toolbox. [P1](#p1) | Serve power users through contextual tools rather than an endlessly expanded settings drawer. |
| gpx.studio | Track surgery: crop/split, merge and extract. [X1](#x1), [X2](#x2), [X3](#x3) | Preserve imported geometry and make precise edits predictable. |
| Bikemap | Bike-oriented profiles, route insights, loops and multi-day planning. Weather availability differs by platform. [B1](#b1) | Present useful route summaries and make scope clear across web/mobile. |

Retki's product opportunity is **one group ride, several skill-level routes, understandable split/rejoin points, shared stops and clear effort plans**. The shared graph already supports the foundation. This is a product judgment, not a claim that competitors lack group features.

## How to read the inventory

**Available**: real implementation. **Partial**: some pieces exist but the workflow is incomplete. **Unavailable**: implementation exists but a required service is disabled. **Missing**: no production integration found. **Verify**: requires targeted interaction/device checks before promising it.

Priority: **P0** reliability/release essentials; **P1** next useful product improvement; **P2** deeper power-user/trip features; **P3** expensive or speculative expansion. “Proposal” is our own recommendation, not an assertion about a competitor.

### Starting, finding places and editing the path

| # | Detail | Retki now | Next action | Priority / reference |
| --- | --- | --- | --- | --- |
| 1 | Open a saved route without recalculation | Fixed in this change | Seed saved leg signatures; opening is not a paid snap operation | P0 |
| 2 | Frame the complete saved route on refresh | Fixed in this change | Initialize on style readiness, before terrain work | P0 |
| 3 | Frame a recovered draft instead of a default city | Fixed in this change | Fit recovered geometry unless the rider already moved the camera | P0 |
| 4 | Do not recenter on name/color edits | Available; checked here | Preserve the rider's inspection position | P0 |
| 5 | Explicit Fit route | Available | Keep discoverable on desktop and phone | P0 |
| 6 | Search addresses and landmarks | Available | Keep explicit result selection | P0 / [S2](#s2) |
| 7 | Search biased toward the visible map | Missing | Add bounded proximity/bbox context where provider terms permit | P1, proposal |
| 8 | Coordinate entry / paste | Missing explicit control | Accept validated decimal latitude/longitude, show axis labels and preview | P1, proposal |
| 9 | Named saved places / home | Missing | Favorites with private-by-default home location | P2 / [C1](#c1) |
| 10 | Current location | Available | Better denial/unavailable feedback; never request automatically | P1 |
| 11 | Select waypoint without deleting it | Available | Preserve explicit destructive action | P0 / [S2](#s2) |
| 12 | Drag waypoint | Available; touch needs wider validation | Keep selected-point identity and clear drag affordance | P0 |
| 13 | Drag route line to reshape | Available on desktop | Complete dedicated touch gesture support | P0 |
| 14 | Insert a point on an existing leg | Available through route context actions | Make insertion order obvious | P1 / [S2](#s2) |
| 15 | Reorder stops in a useful itinerary | Partial: waypoint diagnostics exist, not a polished itinerary | Build a compact named stop list with reorder, focus and distance | P1 / [B2](#b2) |
| 16 | Start here / finish here / insert before or after | Partial contextual editing | Review exact actions as one coherent waypoint menu | P1 / [K1](#k1) |
| 17 | Reverse path | Available | Check one-way constraints and flag any manual reversal limitations | P0 |
| 18 | Close / open a loop | Available | Distinguish simple closing leg from suggested round-trip generation | P1 |
| 19 | Change start on an existing loop | Missing dedicated workflow | Preserve geometry and annotations while rotating traversal | P1 / [R3](#r3) |
| 20 | Undo / redo, keyboard and buttons | Available | Show understandable action names; keep commands atomic | P0 |
| 21 | Escape cancels drawing, selection and menus | Partial across workflows | Audit every transient tool and focus return | P0 / [R4](#r4) |
| 22 | Clear route confirmation | Available | Retain Undo and avoid ambiguous scope across variants | P0 |
| 23 | Double-click zoom without extra point | Available | Preserve gesture disambiguation | P0 |
| 24 | Overlay/control clicks never add routing points | Available | Check every new map overlay for propagation | P0 |
| 25 | Normal wheel/trackpad zoom | Available, no modifier required | Settings drawer scrolling must not zoom the map | P0 |
| 26 | Context menus within viewport | Verify | Check edges, phone keyboard, profile overlap and focus | P0 |
| 27 | Lasso / rectangle selection | Missing | Add only when there are useful bulk path operations | P2 / [R1](#r1) |
| 28 | Cut route before/after selected point | Missing dedicated action | Preview discarded distance and keep Undo | P2 / [C1](#c1) |
| 29 | Crop to selected distance range | Missing | Reuse profile range selection, repair anchors explicitly | P2 / [X1](#x1) |
| 30 | Split into separate routes/stages | Missing | Preserve source and marker assignment | P2 / [X1](#x1) |
| 31 | Join existing routes / trace part of another | Missing | Preview connector and retain originals | P2 / [R3](#r3), [X2](#x2) |
| 32 | Remove dense shaping points without changing track | Missing polished action | Separate control-point simplification from exported geometry | P2 / [R1](#r1) |

### Routing quality and rider intent

| # | Detail | Retki now | Next action | Priority / reference |
| --- | --- | --- | --- | --- |
| 33 | Road / gravel / MTB intent | Available profile controls; provider-dependent | Show active provider capability and honest limitations | P0 |
| 34 | Distinguish map style from routing engine | Partial | Explain that satellite/outdoors changes appearance only | P1 |
| 35 | Recalculate only affected legs | Available, leg cache | Measure latency and paid request count, preserve untouched geometry | P0 |
| 36 | Recalculate selected next leg | Available | Explain what changes before applying | P1 |
| 37 | Apply preference to new legs versus entire route | Partial: new/explicitly recalculated legs | Offer explicit whole-route preview, never silently replace saved shape | P1 / [B2](#b2) |
| 38 | Manual missing-path connection | Available, explicit fallback | Flag unverified/manual distance and missing cue/surface data | P0 / [C1](#c1) |
| 39 | Pin untouched sections while rerouting nearby | Partial via leg/graph structure | Add a clear lock/pin interaction | P1 / [R2](#r2) |
| 40 | Provider-generated alternate suggestions | Missing: host advertises alternatives false | Show candidates and distance/ascent differences before accepting | P2 |
| 41 | Prefer paved / unpaved independently of bike type | Missing explicit policy control | Requires provider support and an honest unknown category | P1 / [S1](#s1) |
| 42 | Prefer fewer climbs / more climbs | Missing | Compare candidates against actual elevation, not an unsupported toggle | P2 / [S1](#s1) |
| 43 | Popular roads versus direct route | Missing | No promise of Strava-equivalent popularity without licensed data | P3 / [S1](#s1) |
| 44 | Fewer stops / turns | Missing | Consider provider-level preference and expose trade-off | P2 / [G1](#g1) |
| 45 | Quiet roads / traffic stress | Missing verified dataset | Licensed/maintained evidence, region coverage and timestamp required | P2, proposal |
| 46 | Avoid a road or draw an exclusion area | Missing | Provider-supported avoidance; preview detour and failure cases | P2, proposal |
| 47 | Distance-target round trip | Missing | Start, target distance, tolerance and candidate preview | P2 / [G1](#g1), [B1](#b1) |
| 48 | Choose starting direction for generated loop | Missing | Explicit preference; no exact-distance guarantee | P2 / [G2](#g2) |
| 49 | Routing request cancellation / stale result rejection | Available engine/context support | Verify under rapid drags and variant switches | P0 |
| 50 | Appropriate transient retries | Partial: BRouter bounded retry; Mapbox uses fallback | Centralize retry budget, cancellation, 429 handling; no retry of invalid input | P0 |
| 51 | No-route explanation and retry | Available | Preserve current route and explain which leg failed | P0 |
| 52 | Cycling legality / access restrictions | Provider-dependent; no independent audit | Flag unknowns; do not claim verified access from successful routing | P1 |
| 53 | Ferry/transit legs excluded from cycling totals | Missing | Explicit travel-mode spans and metric rules | P2 / [R1](#r1) |
| 54 | E-bike-specific range/effort planning | Missing | Only after bike/battery assumptions and routing support exist | P3 / [K1](#k1) |

### Elevation, surfaces and route inspection

| # | Detail | Retki now | Next action | Priority / reference |
| --- | --- | --- | --- | --- |
| 55 | Full-width elevation with distance/height axes | Available | Keep profile visible and useful at narrow sizes | P0 |
| 56 | Ascent and descent totals | Available when every leg has heights | Align smoothing/provenance rules across editor, library and export | P0 |
| 57 | Linked map/profile cursor | Available in both directions; pointer/touch/keyboard profile | Exact-overlap pass chooser remains open | P1 / [C1](#c1) |
| 58 | Missing-height state and retry | Improved here | Bounded loading, clear unavailable state, no invented flat profile | P0 |
| 59 | Recover saved heights into older drafts | Added here | Only exact matching geometry; no overwrite of legitimate zero heights | P0 |
| 60 | DEM sampling independent of animation idle | Fixed here | Abort stale requests; require sampled coverage | P0 |
| 61 | Elevation source / accuracy explanation | Missing visible provenance | Label imported/provider/terrain estimate and sampled resolution | P1, proposal |
| 62 | Re-request / replace questionable elevation | Partial missing-data retry only | Explicit replace action; retain original and Undo | P1 / [X4](#x4) |
| 63 | Grade at cursor | Available: up to 200 m window | Validate source resolution and keep estimated wording | P1 / [K2](#k2) |
| 64 | Zoom a profile range | Available: drag, keyboard, reset | Preserve the distinction from geometry cropping | P1 / [K2](#k2) |
| 65 | Selected-range distance/ascent/descent/grade | Available in section form | Net average grade, independent of route changes | P1 |
| 66 | Climb list with start, length and grade | Available: estimated sustained climbs | Improve detection against representative terrain; no category claim | P1 |
| 67 | Grade-colored profile | Available optional view with numeric legend | Verify against representative data resolution | P1 / [K2](#k2) |
| 68 | Elevation-noise smoothing / bridge artifacts | Missing unified policy | Preserve raw heights; use documented display/total calculation | P1 |
| 69 | Surface classification | Unavailable live provider; saved reports supported | Private/approved analyzer, known/unknown distance, data age | P0 dependency |
| 70 | Show gravel / dirt spans on the route | Partial: report renderer exists | Enable only with real classification; texture reserved for this | P1 |
| 71 | Surface breakdown along elevation chart | Missing | Link chart spans to map, keep unknown visible | P1 / [K1](#k1) |
| 72 | Surface totals / percentages / longest unknown gap | Partial totals/coverage | Add unknown-gap review and click-to-inspect | P1 |
| 73 | Separate surface from way type | Missing full way-type breakdown | Asphalt trail and paved highway are different experiences | P1 / [B1](#b1) |
| 74 | MTB technical difficulty and hike-a-bike | Missing | Source tags, coverage and scale explanation; no automatic certainty | P2 / [K2](#k2) |
| 75 | Surface uncertainty / stale report invalidation | Available geometry fingerprint and coverage | Add provider/data version and targeted recheck | P0 |
| 76 | Inspect road imagery from selected point | Missing | Explicit Street View/Mapillary handoff with privacy notice | P1 / [C1](#c1) |
| 77 | Satellite, outdoors, light/dark map styles | Available | Keep geometry, terrain and interaction state after style changes | P0 |
| 78 | 3D terrain toggle | Available; lifecycle improved here | Keep sampling independent of visual exaggeration | P1 |
| 79 | Cycling network / official-route overlays | Missing explicit overlay | Check coverage, licensing and rendering budget | P2 / [B3](#b3) |
| 80 | Heatmaps / community photos | Missing | External licensed/community datasets; not a cheap cosmetic toggle | P3 / [S1](#s1) |
| 81 | Wind / weather along route and planned time | Missing | Timestamped forecast and rough arrival assumptions, bounded caching | P2 / [R1](#r1), [K1](#k1) |
| 82 | Snow, air quality, mobile coverage | Missing | Region-specific optional layers only after core quality | P3 / [R1](#r1) |
| 83 | Detect gaps, backtracks and sparse geometry | Available heuristic review | Highlight exact span, allow intentional dismissal | P0 |
| 84 | Detect inaccessible / unsafe / closed roads | Missing verified feed | Never equate geometry checks with safety approval | P1 dependency |

### Group variants, annotations and customization

| # | Detail | Retki now | Next action | Priority / reference |
| --- | --- | --- | --- | --- |
| 85 | Duplicate A into independently editable B | Available | One obvious action and immediate active-copy confirmation | P0 |
| 86 | Draw alternate between split and rejoin | Available shared graph | Improve touch selection and explain which variant changes | P0 |
| 87 | Compare distance/ascent and copy lineage | Available | Add concise surface and effort differences when known | P1 |
| 88 | Shared editing versus active-only editing | Available for linked annotations/branches | Plain-language scope before an edit affects several options | P0 |
| 89 | Assign a branch to another variant | Available | Show preview and undoable Apply | P1 |
| 90 | Different start / finish warnings | Available 25 m comparison | Explicit meeting-point plan for separated groups | P1 |
| 91 | Shared regroup markers | Available | Add an itinerary of split → regroup → finish | P1 |
| 92 | Relative arrival estimates at regroup | Missing | User-set group speeds and stop durations; show ranges, no athlete-data dependency | P2, proposal |
| 93 | Public variant switching without scroll reset | Available | Retain deep links, Back/Forward and matching GPX | P0 |
| 94 | Effort sections through the profile | Available: chart selection or distance entry | One creation workflow; preserve existing map editing | P1 |
| 95 | Custom section names/types/colors | Available | Reusable club templates rather than retyping every route | P1 |
| 96 | Section boundary dragging | Available desktop; touch partial | Add precise distance fields and touch parity | P0 |
| 97 | Overlapping effort / surface annotations | Partial graph/render support | Define precedence and separate factual surface from rider intent | P1 |
| 98 | Automatic effort labels for newly drawn legs | Removed by product choice | New sections use the profile exclusively | P2 |
| 99 | Regroup, water, cafe, repair, hazard, lodging markers | Available | Make insertion and category selection faster | P1 |
| 100 | Marker details / links and variant assignment | Available structured fields | Validate links and simplify empty fields | P1 |
| 101 | POI directory search along a route corridor | Missing | Separate directory search from address geocoding; bounded radius/category | P2 |
| 102 | Stop durations / opening hours / refill gaps | Missing | Start with manual durations; licensed fresh opening hours later | P2, proposal |
| 103 | One canonical route appearance editor | Available | Keep color/gradient/width together, avoid duplicate settings | P0 |
| 104 | Gradient stops / repeat / shared animation | Available | Respect reduced motion and ensure predictable legends | P1 |
| 105 | Direction symbols, size/spacing and route labels | Available; visual acceptance still open | Review at multiple zooms/themes; arrows must communicate travel | P0 |
| 106 | Compact start/finish icons and shaping points | Available | Handle coincident loop endpoints, dense points and high contrast | P1 |
| 107 | Reusable visual / effort presets | Missing | Save club defaults and apply as one undoable operation | P2 |
| 108 | Custom uploaded icons / photos | Not production-ready | Durable validated storage and deletion lifecycle before exposure | P3 |
| 109 | Map label collision / multiple shared roads | Verify | Avoid duplicated labels and ambiguous overdraw | P1 |
| 110 | Profile/map selection distinguishes overlapping passes | Partial anchors, no polished lap chooser | Show distance/pass when a road is traversed more than once | P1, proposal |

### Files, library, publishing and riding

| # | Detail | Retki now | Next action | Priority / reference |
| --- | --- | --- | --- | --- |
| 111 | GPX import preserves route shape | Available locked geometry | Clear imported versus editable-routing mode | P0 |
| 112 | GPX export of displayed variant | Available | Round-trip heights/POI/sections against actual target devices | P0 |
| 113 | Import multiple GPX tracks as separate routes | Verify parser; no polished batch flow | Preview tracks and choose merge/separate, never silently connect gaps | P1 / [X3](#x3) |
| 114 | Batch file import with deduplication | Missing | Bounded queue, duplicate preview, per-file errors and cancellation | P2 |
| 115 | FIT / TCX / KML import/export | Missing production adapters | Add formats for a concrete rider/device need, not checkbox parity | P2 / [R2](#r2) |
| 116 | Device turn cues / course points | Missing complete navigation pipeline | Provider instructions, editable cue model and export compatibility | P1 / [R5](#r5) |
| 117 | Step-by-step cue review | Missing | Map focus, edit text/type, confirm and progress | P1 / [R5](#r5) |
| 118 | Printable cue sheet / PDF map | Missing | Useful low-tech handoff, including variant and version | P1 / [C1](#c1) |
| 119 | Direct Garmin / Wahoo send | Missing | OAuth and partner feasibility first; manual file handoff first | P2 |
| 120 | Mobile voice / offline navigation / rerouting | Missing native navigation | Separate large product investment; GPX handoff first | P3 / [R1](#r1) |
| 121 | Strava account route import | Missing | Route-only OAuth, pagination, limits, deduplication and revocation review | P2 dependency |
| 122 | Route library thumbnails | Available private local SVG | Retain lazy loading and no external geometry thumbnail upload | P0 |
| 123 | Library search, tags, folders, collections | Partial name selection; no rich organizer library | Search plus distance/ascent/surface filters, then collections | P1 / [P1](#p1) |
| 124 | Durable saved version history | Missing; Undo is session-local | Bounded revisions, restore preview and author/time | P1 / [R1](#r1) |
| 125 | Concurrent organizer edit conflict | Verify; no reviewed conflict UX | Version/ETag check and recoverable conflict, never silent overwrite | P0 |
| 126 | Explicit unsaved/saved/draft state | Partial recovery and save status | Dirty indicator, saved timestamp, leave-page warning when needed | P0 |
| 127 | Route privacy independent of ride visibility | Partial inherited access rules | Document audience and publishing boundaries; default private drafts | P0 / [S1](#s1), [B2](#b2) |
| 128 | Public route description and version | Partial ride presentation | Explain route intent, caveats, variants and updated date | P1 |
| 129 | Multi-day itinerary | Missing | Separate daily stages from skill-level variants; overnight anchors | P2 / [K3](#k3) |
| 130 | Comments / route corrections / collaborative edit | Missing route-specific workflow | Start with report-a-problem tied to distance/version | P2 |
| 131 | Public route voting | Missing, optional | Only add if the club scheduling workflow needs it | P3, proposal |
| 132 | Selling routes | Missing, explicitly later | Provenance, previews, seller rights, payment/refunds, tax and access control | P3 |

### Small UX details that affect perceived quality

| # | Detail | Retki now | Next action | Priority |
| --- | --- | --- | --- | --- |
| 133 | Name and Save visible without scrolling | Available | Keep identity at top and independent Save footer | P0 |
| 134 | Persistent selected variant / selection breadcrumbs | Partial tabs/context | Make A/B scope visible in every relevant editor | P0 |
| 135 | Consistent typography and restrained emphasis | Improved; further visual audit needed | One hierarchy, labels not all bold, clean spacing | P1 |
| 136 | Keyboard shortcut help | Missing discoverable guide | Small accessible shortcuts panel and tooltips | P1 / [R4](#r4) |
| 137 | First-run guided route creation | Missing | Dismissible sample flow: start → shape → variant → section → save | P1 |
| 138 | Contextual help rather than long permanent instructions | Partial | Show next action for current tool, not all instructions at once | P1 |
| 139 | Kilometer/mile and elevation unit preference | Missing complete preference | Convert display/input consistently, store canonical meters | P1 / [C1](#c1) |
| 140 | Estimated riding time with manual pace | Missing | Simple editable assumption; stops shown separately | P1 / [K1](#k1) |
| 141 | Color-blind / low-contrast variant identification | Partial letters and colors | Letters, labels and focused outlines; not color alone | P0 |
| 142 | Reduced-motion preference | Verify | Disable route animation by default when requested | P0 |
| 143 | Keyboard-only waypoint/section editing | Partial | Focusable itinerary and distance controls; map gestures optional | P0 |
| 144 | Screen-reader summaries / announced progress | Partial labels/status/profile keyboard | Text route summary and announced selected variant | P1 |
| 145 | Phone keyboard and safe-area layout | Partial responsive drawer | Check short screens, not only standard phone height | P0 |
| 146 | Profile resize/collapse and map-only inspection | Missing user control | Restore toggle stays visible; remembered local preference | P1 / [X5](#x5) |
| 147 | Loading/error states preserve last good route | Partial | Distinguish tiles, routing, elevation and surface failures | P0 |
| 148 | No token or private route leakage in logs | Existing safeguards; ongoing requirement | Redact provider URLs, auth and geometry from diagnostic errors | P0 |
| 149 | Global coverage / antimeridian / high latitude | Verify builder | Bounds, world wrapping, gradients, profile and GPX round-trip checks | P0 before worldwide claims |
| 150 | Browser storage denial / quota exhaustion | Partial nonblocking save design | Recovery warning and export option; server Save remains usable | P0 |
| 151 | Long-route interaction remains responsive | Bounded points/variants and per-pixel profile | Benchmark maximum document on modest phone, profile worker if needed | P0 |
| 152 | Map/route failure recovery without full reload | Partial individual retry controls | Clear retry path; no lost edits or automatic rerouting storm | P0 |

## Immediate bugs: findings and changes

The affected saved Lame Man route contained 1,343 geometry points and valid heights on all 18 saved legs during the read-only inspection. Its browser map nevertheless stayed at the Hamilton fallback and never called fit. The screenshot's recovered local draft cannot be read from another browser; its exact contents are not proven by the server snapshot.

The renderer initialized interactions and application contributions on Mapbox `load`. Its animated paint work can keep that event from arriving. As a result, route fitting and missing-height enrichment could both remain uninitialized. Initializing once at `style.load` fixes this dependency while preserving layers after later style changes. The actual affected route now frames correctly in the local verification browser.

A second defect amplified the problem: the routing planner scheduled existing editable routes without seeding its known leg signatures, so opening the saved route requested all its legs again. This can replace saved heights with a provider's heightless geometry and adds unnecessary cost. The planner now seeds complete saved legs and resets its signature cache on document replacement; only missing or subsequently changed legs need routing. Complete recovered drafts are not automatically recalculated.

Older recovered drafts can lack heights that the saved matching route already has. Recovery now copies heights only for exactly matching leg geometry, including shared-network legs. Changed geometry never receives those stale heights.

For truly missing heights, the previous helper waited for `idle` once and could fill unmeasured leading/trailing areas from a handful of successful samples. It now checks on a bounded timer, supports cancellation, requires every selected terrain sample, and interpolates by traveled distance between those samples. No fabricated flat ends. Loading/unavailable feedback and Retry replace an indefinite empty promise. Null imported heights remain unknown; genuine zero-meter heights remain valid.

Terrain remains a **map-data estimate**, not a surveyed elevation service. Sampling is bounded to at most 513 selected points per attempt and eight seconds; long/dense routes may miss short climbs, and incomplete/offscreen coverage can still be unavailable. Retry frames the route explicitly. A dedicated elevation pipeline with cached provenance and documented resolution is still a P1 improvement. A provider or import supplying complete heights avoids terrain work altogether.

## Elevation inspection slice

The profile now shows windowed grade, supports drag/keyboard zoom and reset, and reports visible-range ascent/descent. Builder tools share the profile toolbar. A climb inspector links estimated sustained rises to the map and chart; starting a section from that zoomed view preselects the visible interval and shows distance, ascent, descent and net average grade. Public profiles receive grade and zoom without editing controls. All of this uses existing heights locally, with bounded/cached analysis and no extra routing/enrichment call. The follow-on slice adds grade coloring with a numeric legend and hit-tested map-to-profile hover, removes map/automatic section creation, trims distance fields, and preserves section entry when heights arrive. Provider provenance, surface spans and an exact-overlap pass chooser remain separate work.

## Recommended sequence

1. **Reliability gate first.** Finish camera/profile recovery, touch editing, in-place failure recovery, visibility/scoping, accessible contrast and save/conflict behavior. Every visible control must have a working backend or an honest disabled state. Measure mobile interactions before adding more configuration.
2. **Make the route inspectable.** Surface provider decision; known/unknown spans; grade at cursor, climb list, profile range metrics, road imagery handoff and clearer review findings. These improve confidence much more than another gradient preset.
3. **Make the group workflow excellent.** Clear itinerary with named stops; edit scope; split/rejoin summary; shared regroups; comparison of distance, ascent and known terrain. Later add explicit group-pace arrival ranges without athlete imports.
4. **Make it useful outside Retki.** Reliable GPX round-tripping, device cue model/review, printable cue sheets, library search and durable versions. Verify files on actual Garmin/Wahoo workflows before calling them compatible.
5. **Add deeper planning.** Controlled routing preferences/candidate previews, crop/split/join, multi-day stages, route-only Strava import and reusable club presets.
6. **Only then expand expensive products.** Popularity datasets, weather layers, native offline navigation, collaborative editing and sales. The experimental natural-language editor stays separate until deterministic edits and preview/Undo are trustworthy.

A useful first-run guide can double as a UX acceptance scenario: create a road loop, adjust one leg, duplicate B to skip a climb, mark a race-effort interval, add shared water/regroup, compare, save, reopen and download B. If that requires hunting through tabs or re-explaining scope, the UI needs work.

## Performance, cost and architecture implications

No event bus is required to make map dragging fast. Routing must remain a debounced, cancellable request for changed legs, with cached results and stale-response protection. Background jobs are appropriate for batch imports, PDF rendering, optional enrichment and thumbnail generation. Putting interactive routing behind a queue adds another wait and does not improve provider quality.

Keep the shared route graph as the canonical model; derive the rendered GeoJSON, metrics and exports from it. Several independent copies of route truth are a bigger correctness risk than the choice of framework. Separate route geometry from optional, fingerprinted elevation/surface/cue facts so changing a color does not invalidate analysis or trigger a provider request.

Low-cost order:

- Reuse saved heights and existing leg caches; avoid provider calls for open, style, section and variant-inspection actions.
- Preserve bounded payloads, lazy local outlines, metadata-only lists and paginated management/public collections. Do not instantiate a live map for every card.
- Instrument routing latency, cache hits, cancellations, provider failures, tile errors and edit-to-render time. Never include tokens or raw private coordinates in metric labels/logs.
- Benchmark at 50 stops, 12 variants and 10,000 points per flattened variant, within the 1 MiB save limit. Record device/browser and p50/p95 rather than claiming unmeasured speed.
- Move expensive derived calculations off the main thread only when a profile shows they block interaction. Prefer incremental metrics before adding infrastructure.
- A private surface/elevation/routing deployment needs actual regional/global memory, storage, update and operations estimates. Self-hosting is not automatically cheaper, and a tiny Render instance is not a credible global routing promise. Keep Mapbox maps independent of future routing-provider changes.
- New data services need a bounded cache, timeout, concurrency cap, retry budget and cost ceiling. Never silently send private geometry to a public demo. Browser `pk` tokens are public credentials and should have origin restrictions; secret routing/provider tokens remain server-side.

Important current integration limits: Mapbox's adapter returns road geometry without elevations or turn instructions (`steps=false`); gravel/MTB use the configured BRouter path/fallback. The host returns one candidate and advertises no alternatives. A richer engine UI cannot make those missing provider results appear. The 25-coordinate Mapbox request limit is chunked on the server; Retki's supported route save limit is 50 stops per variant. Changing providers still requires capability, licensing and quality checks.

## Acceptance checks for future work

For each route feature, verify new → edit → Undo/Redo → Save → reopen → public preview → export, with A/B scope and a recovered draft. Include a loop, overlapping out-and-back, missing heights, mixed surfaces/unknowns, failed provider, phone, short viewport and a long global route. Confirm that appearance and annotation edits make zero routing calls. Test manual routing honestly: it creates geometry, not verified access or navigation instructions.

Browser checks for this change are local and make no writes to the user's saved route. They cover saved/recovered profiles, animation, camera framing, unchanged pan, theme changes, phone layout, null coverage, zero heights and cancellation. Complete route opens make zero snap requests; a deliberately incomplete draft requests exactly its one missing leg. Delayed terrain uses a deterministic mock; a separate real Mapbox tile check recovered all missing heights for the affected route's slightly shifted local draft and enabled 3D terrain. These checks do not establish DEM availability everywhere or certify device/navigation compatibility.

## Official sources

The feature inventory references these specific documents. Features listed as proposals or Retki findings are our own analysis. Source text has been summarized briefly; consult the linked document for complete instructions and current subscription/platform conditions.

<a id="s1"></a>**S1 — Strava:** [Website route creation and management](https://support.strava.com/en-us/articles/15401971-how-do-i-create-and-manage-routes-on-the-strava-website).

<a id="s2"></a>**S2 — Strava:** [Custom waypoints](https://support.strava.com/en-us/articles/15401644-how-do-i-add-custom-waypoints-to-my-strava-routes).

<a id="r1"></a>**R1 — Ride with GPS:** [Advanced route planning](https://support.ridewithgps.com/hc/en-us/articles/4415470200859-Advanced-Route-Planning).

<a id="r2"></a>**R2 — Ride with GPS:** [Route Planning 101](https://support.ridewithgps.com/hc/en-us/articles/4415462488475-Route-Planning-101).

<a id="r3"></a>**R3 — Ride with GPS:** [Trace tool](https://support.ridewithgps.com/hc/en-us/articles/4415470211739-Trace-Tool).

<a id="r4"></a>**R4 — Ride with GPS:** [Keyboard shortcuts](https://support.ridewithgps.com/hc/en-us/articles/21415203276827-Keyboard-Shortcuts-in-the-Route-Planner).

<a id="r5"></a>**R5 — Ride with GPS:** [Cue review](https://support.ridewithgps.com/hc/en-us/articles/4419019580443-Cue-Review-Tool).

<a id="k1"></a>**K1 — Komoot:** [Website planning](https://support.komoot.com/hc/en-us/articles/360022828772-Placing-waypoints-at-the-end-of-the-Tour), [app planning/platform details](https://support.komoot.com/hc/en-us/articles/4403138423066).

<a id="k2"></a>**K2 — Komoot:** [Planning tips: elevation, surfaces and trail difficulty](https://www.komoot.com/help/routeplanner).

<a id="k3"></a>**K3 — Komoot:** [Multi-day routes](https://support.komoot.com/hc/en-us/articles/4410173116954-Plan-and-navigate-multi-day-Tours).

<a id="g1"></a>**G1 — Garmin:** [Creating courses in Garmin Connect](https://support.garmin.com/en-US/?faq=tWx3JQyjlU474jqa91EJs8).

<a id="g2"></a>**G2 — Garmin:** [Round-trip popularity routing](https://support.garmin.com/en-GB/?faq=4SKJEVdUWL11K9escSVn96).

<a id="c1"></a>**C1 — cycle.travel:** [Advanced planning, profile, imagery and printing](https://cycle.travel/advice/map/advanced), [basic route planning](https://cycle.travel/help/route_planning).

<a id="p1"></a>**P1 — plotaroute:** [Official feature/creation overview](https://www.plotaroute.com/), [planner controls](https://www.plotaroute.com/traceroute).

<a id="x1"></a>**X1 — gpx.studio:** [Crop and split](https://gpx.studio/help/toolbar/scissors).

<a id="x2"></a>**X2 — gpx.studio:** [Merge](https://gpx.studio/help/toolbar/merge).

<a id="x3"></a>**X3 — gpx.studio:** [Extract tracks and segments](https://gpx.studio/help/toolbar/extract).

<a id="x4"></a>**X4 — gpx.studio:** [Request or replace elevation](https://gpx.studio/help/toolbar/elevation).

<a id="x5"></a>**X5 — gpx.studio:** [View controls](https://gpx.studio/help/menu/view).

<a id="b1"></a>**B1 — Bikemap:** [Planning and platform-specific insights](https://help.bikemap.net/hc/en-us/articles/360017455379-Planning-routes).

<a id="b2"></a>**B2 — Bikemap:** [Editor tools and recalculation scope](https://help.bikemap.net/hc/en-us/articles/360017399060-Planning-routes-with-the-route-planner).

<a id="b3"></a>**B3 — Bikemap:** [Surface/way-type/official-route insights](https://blog.bikemap.net/whats-new/improved-route-insights-now-along-the-route/).

**Technical source — Mapbox:** [Query terrain elevation example](https://docs.mapbox.com/mapbox-gl-js/example/query-terrain-elevation/). The example distinguishes style readiness, tile loading and unexaggerated height queries; Retki's animated renderer needs bounded readiness handling rather than depending on `idle`.
