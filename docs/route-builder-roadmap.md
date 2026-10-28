# Route builder roadmap

Updated 2026-10-27. This is the delivery plan, not a claim that every item exists. Work through the phases in order; finish each flow before adding another control. The [competitive audit](route-builder-competitive-audit.md) remains the detailed inventory of 152 capabilities across eight planners, including small features and official sources. The [current guide](route-builder.md) documents shipped behavior; [mapper parity](mapper-parity.md) tracks upstream reuse.

## Maintenance baseline

The editor and public previews share one renderer, typed elevation/profile tools,
terrain recovery and surface overlays. Saving/draft ownership, provider adapters,
menu policy, overlay preparation and static renderer setup have explicit modules.
Modern saves persist one authoritative graph; primary geometry and summaries are
server-derived caches. Legacy records migrate when saved, without a bulk rewrite.
Unused playground controls, duplicate public rendering and the generic route-review
inspector are removed. Hidden decorative patterns do no animation work. Ride forms
keep secondary settings in disclosures and preserve edits after validation failures.
See [maintenance boundaries](mapper-maintenance.md) for the implementation contract.

This baseline is verified locally, including real-SDK rendering and browser save/
reopen checks. It does not complete guided planning, touch parity, device exports or
hosted release gates. The original competitive audit is a dated research inventory;
this roadmap and the current guide take precedence for current implementation state.

## 1. Finish the essentials and establish clear homes

| Area | Current state | Next work / acceptance |
| --- | --- | --- |
| Route identity and saving | Persistent Save, revision conflicts, idempotent create, explicit draft recovery and edits-during-save retention verified locally | Real-device failure/recovery pass; server version history remains separate. |
| Map interaction | Normal wheel zoom, delayed single click, waypoint menu, line dragging | Verify touch parity for waypoints, lines, markers and section boundaries; controls must never add points. Keep double-click zoom separate from placement. |
| Marker editor | Categorized stops, custom names, typed fields and variant assignment exist; this slice improves editor icons, styling, layering and bounds | Replace remaining letter glyphs on the map with recognizable icons; provide keyboard navigation and a compact stop list. Keep popovers accessible, scrollable and above controls on small screens. |
| Elevation and sections | Full-width profile, cursor grade, optional grade colors, zoom, climb list and profile-only section creation | Section definitions, saved-section list and settings now live in the profile-side Sections panel, with map Edit section opening that same panel. Preserve selection when heights arrive. Trim numeric zeros without losing precision. Distance-only entry must work without heights. |
| Variants | Duplicate, branch, compare and per-variant editing exist | Give variants their own compact menu: name, duplicate, branch, compare, delete. Clearly distinguish a variant from a different saved route. Show what an edit affects; preserve shared sections/markers intentionally. |
| Appearance | Canonical appearance editor and global animation setting exist | Keep one way to change color, accessible swatches, consistent spacing and visible direction arrows at different zooms. Explain active versus comparison styling. Reserve surface texture for factual surface data. |
| Layout and onboarding | Some contextual instructions exist | Reduce tab switching and excess bolding. Add a short dismissible first-use guide with replay: shape route → inspect profile → add section/stop → compare variant → save. Guide must not obscure controls. |

These are the intended homes: **route identity/save** always available; **elevation** owns sections, grade, climbs and range inspection; **variants** owns alternatives; **stops** owns markers and itinerary; **appearance** owns visual settings. Do not duplicate controls across these homes.

## 2. Make stops and route comparison useful

- Add an ordered, named itinerary with search, reorder, insert, replace, remove and focus-on-map actions. Distinguish a destination where the rider stops from a shaping point that only steers the route. Changing a destination changes the route; adding an annotation marker must not silently reroute it.
- Support the existing stop categories: regroup, cafe, water, food, viewpoint, photo, repair, first aid, toilets, hazard, parking and lodging. Show meaningful details in the public preview as well as the editor; retain custom labels, notes, category fields and explicit variant membership through save/reopen/export where supported.
- Add optional nearby point-of-interest search separately from address search. Show the actual selected result and attribution; do not imply that a business is open, water is potable or a stop is accessible without evidence. Search should follow the map area with bounded results and cancelled stale requests.
- Improve route comparison around the group's needs: distance/ascent differences, shared and diverging stretches, shortcuts and rejoining points. Switching a route or variant must preserve page scroll and avoid unnecessary camera resets.
- Make the public page present a chosen ride route and its variants coherently, rather than treating every saved library route as a competing option. Keep route thumbnails useful and lightweight.
- Check undo/redo for all of the above, loading/empty/failure states, keyboard focus, touch targets, screen-reader labels, long names and narrow/short screens. These small details are part of completion.

Acceptance: someone unfamiliar with the builder can create a ride with a cafe stop and a shorter group variant, inspect the climb, mark an effort section, save and share it without reading documentation or losing work.

## 3. Trustworthy surfaces, navigation and portability

| Work | Dependency and completion bar |
| --- | --- |
| Gravel/off-road highlighting | BRouter/OSM analysis and geometry-bound cache invalidation exist. Confirm the production provider arrangement and representative corridor coverage before launch. Preserve paved/gravel/compacted/dirt/unknown distinctions, source/freshness and missing coverage. Unknown is not paved. Never send private route geometry to an unapproved demo. |
| Surface review | Show coverage and distance breakdown, map/profile correspondence and manual geometry caveats. Invalidate cached analysis when geometry changes. Texture belongs to detected surface, not arbitrary route decoration. |
| Technical MTB terrain | Preserve explicit `mtb:scale` / applicable directional difficulty evidence through routing, reports and caches before adding a technical-trail indicator. BRouter supports these OSM tags, but Retki's current surface report does not preserve them. Missing difficulty is unknown; dirt, gravel, a path classification or steepness alone must not imply MTB terrain. Keep this separate from the simple Paved / Unpaved / Unknown surface display. |
| Third-party hazard overlay (future) | Add an optional, read-only hazard layer to public rider-facing route maps. Candidate data includes closures, construction, flooding and reported road/trail hazards. Choose a provider after checking cycling relevance, regional coverage, licensing, freshness and cost. Show source and last-update time; distinguish no reports from unavailable coverage. Fetch by visible map area, cancel stale requests and cache according to provider terms. Keep secret credentials server-side and fetch area data without uploading saved route geometry. Overlay failures must leave the route usable. This is a future consideration, not a launch requirement. |
| Turn cues | Obtain provider-backed instructions; associate them with route distance and support inspection. Do not derive confident navigation instructions from a line alone. |
| Device exports | Verify real GPX/TCX/FIT compatibility and cue/marker preservation for intended devices before advertising support. Document limitations per format. Preserve imported geometry/elevation rather than gratuitously snapping it again. |
| Strava route import | Import the user's routes, with explicit authorization, pagination, quotas and deduplication. Preview before importing, support resumable batches and revoke access cleanly. Athlete/activity ingestion is outside this scope. |
| Durable history | Add server-side versions and recovery/conflict behavior, beyond the current browser-local draft. Avoid silent overwrite from another tab/device. Bound retention and storage. |

Do not promise Strava's popularity/heatmap intelligence without equivalent licensed data. Elevation, surface and routing quality are different capabilities; report uncertainty separately.

## 4. Explore guided planning (product experiment)

This idea is planned for discovery; it is **not an implementation requirement yet**. Prototype the flow before adding automated route generation.

1. **Set context:** city or start location, loop versus one-way, bike/surface preference and approximate distance. Search the map or use location with permission.
2. **Choose places:** search for places the rider wants to visit. Make stop versus pass-through explicit; let the rider choose the initial order.
3. **Connect one leg at a time:** propose a connection, show distance, climb and known surface, then accept or adjust it. Keep accepted legs intact and recalculate only the changed connections. Permit normal map editing throughout.
4. **Review the whole ride:** total distance/ascent, stops, return journey and gaps/unknowns; then save using the existing editor.

The first prototype needs no LLM. It should help riders make decisions rather than generate one opaque route and hope it is good. Automatic stop ordering, target-distance loops, quiet-road scoring, scenic recommendations and richer cycling preferences are separate later experiments requiring provider/data and quality evaluation. Show tradeoffs and let riders reject suggestions.

Acceptance for a future prototype: a visitor can choose three destinations, approve each connection and modify the middle stop without rebuilding accepted legs or losing annotations. Invalid/impossible requests produce an actionable choice, not invented roads or safety claims.

## 5. Later experiments and scale

- Keep the existing-map language assistant isolated on its experimental branch. Prefer constrained edits such as “mark 10–50 km of variant A as race effort” or “change its color.” Resolve names/ranges explicitly; preview a structured change, apply as one undoable action, and require normal Save. Do not send credentials or full geometry by default. Natural-language directions-to-route generation remains a separate, harder problem.
- Evaluate self-hosted GraphHopper or another engine when actual usage/cost/customization needs justify operating it. Keep provider boundaries replaceable. Compare cycling quality, regional data freshness, waypoint limits, memory and global coverage costs before migration.
- Monetization is far beyond initial launch. Future ideas below do not justify payment infrastructure or a speculative commerce model now.
- Treat remaining audit rows as a backlog, including minor interaction/export details. Before declaring a phase complete, update the corresponding audit statuses with evidence rather than counting visible buttons.

## Long-term product direction (after the core earns adoption)

These are ideas to preserve, not current release commitments or implemented features:

- **Premium routes:** creators may eventually sell route packages. Define what makes a purchase valuable, route ownership/licensing, delivery and updates before choosing a marketplace design. Passwordless accounts already exist; buyer/seller permissions and entitlements would be future work. Do not require a new account system just to anticipate sales.
- **Race planning:** let organizers build a race around routes and course variants, with start/finish, checkpoints, aid stations, cutoffs, organizer information and a coherent public event page. Explore the organizer workflow first; registration, ticketing, timing/results and federation requirements are separate scope decisions.
- **Sponsor connections:** consider event sponsor profiles, sponsorship opportunities and a way for organizers and potential sponsors to connect. Validate a useful matching/contact flow before building a generic social network or sponsorship marketplace.
- **Race photography:** associate galleries with an event and photographer; help riders find their images, then consider licensing/download purchases. Evaluate bib/time/location search and photographer-supplied tags before considering biometric search. Permission, attribution and rights need explicit decisions.
- **Platform share:** the suggested 1% is an idea, not a chosen business model. Assess payment costs, refunds, disputes, taxes, payouts, storage and support before setting a fee. No payment-provider choice or financial implementation is approved here.

Keep race organization separable from selling things. Reuse routes, places and existing identities when the workflow proves useful; avoid speculative tables, microservices and dependencies today.

## Performance, cost and security constraints for every phase

- Keep map interaction on the client; hit-test first, throttle hover to one animation frame, cache geometry-derived work and bound chart/DOM complexity. Measure representative long routes and small devices.
- Recalculate only changed legs. Cancel stale searches/routing/analysis, cap results and payloads, debounce appropriately, and use bounded retries only for transient failures. Reopening a complete route should make zero routing requests.
- Cache reusable results with geometry/provider/version keys and explicit invalidation; do not mix private data into public caches. Prefer simple caches before introducing services.
- Background jobs suit expensive imports, surface analysis and exports. They do not make pointer movement faster. Introduce a durable queue when needed, with idempotency, bounded concurrency, retry limits and visible status; keep interactive editing responsive independently.
- Track routing/search latency, error rate, queue age, provider spend, database query latency and large-route memory. Establish measured budgets before making scale claims. Preserve existing pagination, spatial bounds/indexes and visibility checks.
- Keep server secrets out of bundles/logs; public map tokens need appropriate scope and URL restrictions. Avoid geometry in routine logs, obtain necessary provider consent and document retention. No new external service, paid infrastructure or AI usage is authorized by this roadmap alone.

## How to use this plan

Deliver small, complete flows in phase order, validate them on desktop and touch, update the guide and audit, then mark the relevant item done. Reuse the existing mapper implementation before inventing a parallel feature. Existing checks and focused browser verification remain the gate; a new permanent unit-test suite is deferred at the user's request. A feature is complete when its underlying behavior, save/reopen path, failure state and public presentation work—not merely when its controls appear.
