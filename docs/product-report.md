# Retki: product and feature report

Implementation snapshot: 29 October 2026. This report describes the current Go application. “Available” means implemented in the application; it does not mean a public production deployment has launched. Features that depend on map, routing or surface services need those services configured.

## What Retki is

Retki helps people discover cycling rides and helps organizers plan, publish and maintain them. Its main differentiator is the route builder: an organizer can shape a ride, understand its elevation and known surfaces, mark useful stops and effort sections, and offer alternatives for people with different abilities.

For example, a club could publish a Saturday ride with a full-distance route and a shorter option that skips a climb. Both options belong to the same route family. Riders can compare them on the public page, inspect the hills and download the option they intend to ride. The organizer can reuse that route on future dates without drawing it again.

Retki is currently a planning and sharing application. It is not an activity tracker, turn-by-turn navigation app or route marketplace.

## How the information fits together

Four concepts explain most of the application:

| Concept | What it represents | Example |
| --- | --- | --- |
| Ride | The organizer's continuing group or ride page | Breakfast Cycling Club |
| Departure/date | One scheduled occurrence, with its own time, meeting point and details | Saturday at 08:00 |
| Saved route | A reusable route document in that ride's library | Escarpment coffee loop |
| Variant | An alternative within that route document | A: full loop; B: shorter loop |

A departure has one assigned saved route. That route can contain several variants. Separate routes in the organizer's library are not automatically alternatives for the same departure. A repeat is a scheduling rule that creates departure dates; it is not another route.

Management uses two tabs: **Ride** for one-off dates, repeats and ride details,
and **Routes** for reusable maps. A one-off date can include its meeting point
and saved route when created; no repeat is needed. Drawing or importing a map
alone also needs no date. Visibility and description are in the optional
**Ride details and visibility** section on the same page.

## Discovering and attending a ride

People can browse public rides and cycling places without an account. Discovery includes map and calendar views, text search, and location-based filtering. Ride search covers the name, city and description; place search covers the name, city and address. Nearby searches use coordinates and a chosen radius rather than matching city names alone.

Public ride details omit unfilled statistics and repeat route metrics only when no mapped route is assigned. Meeting-point directions remain available without an extra static-map request.

The public ride page brings together the selected departure's time, meeting point, planned terrain, group style, notes and assigned route. Group styles distinguish no-drop, regroup and drop rides. Expected terrain can include several choices—road, gravel and mountain-bike trails—because a ride can be mixed. These are organizer descriptions, separate from measured surface analysis.

The departure picker shows six dates at a time, grouped by month and year, with earlier/later paging. Paging preserves the displayed route and page position. Links identify a particular departure, including when there are multiple starts on the same day. Calendar subscription feeds are also available.

When a route has variants, switching between them updates the map, elevation, metrics and GPX download in place. It does not reload the whole page or jump the reader back to the top. The selected option can be shared through its URL, and browser Back/Forward restores the choice.

## Organizing rides and schedules

Organizers sign in using an emailed code. Only ride owners and platform administrators can manage rides; organizer invitations and shared management have been removed. Visibility can be public, unlisted or private. Public rides appear in discovery; unlisted rides are accessible through their link without appearing in discovery; private rides require authorized access. An unlisted link is a sharing mechanism, not the same protection as a private ride.

The management area contains the ride overview, schedule, route library and settings. The overview highlights the next departure and upcoming activity. Future dates are grouped into collapsible months rather than presented as one long undifferentiated list.

Organizers can create individual departures or repeating schedules with a time, timezone, recurrence and start/end bounds. Repeats generate matching dates up to 18 months ahead. A last date makes a series finite. Each departure can have its own route, terrain choices, meeting details and notes.

The route picker combines searchable names with route outlines, distance and climbing. Meeting-point/address fields offer geocoding suggestions when permanent geocoding is explicitly configured; selecting a result confirms its coordinates. Manual entry remains possible. Editing an address clears its previous pin so an old location is not silently retained.

Date editing shows status beside the start time in the first section. Timezone has its own disclosure; manual distance/climbing opens automatically when estimates exist without a mapped route. These values remain intact when hidden. New dates inherit an existing ride timezone, with an explicit override available. Validation failures retain submitted edits.

Dates can be edited, cancelled or deleted individually. Cancelled dates can be restored; deleted dates disappear and are not regenerated by repeats. Updating a repeat applies changes to future dates still following that repeat while preserving past dates and individually customized departures. Removing a repeat stops generation and archives its inherited future dates; it does not sweep away separately edited or historical dates. This provides a bulk fix for a series without destroying deliberate exceptions.

## Drawing and editing a route

The builder opens from a ride's Routes tab. The route name stays near the top of the controls, and Save remains visible in the drawer footer. One controls panel keeps variants, place search and collapsible routing, appearance, circuits, markers and GPX settings together. Surface analysis runs automatically. Elevation and sections have their own workspace along the bottom.

In routed mode, clicking the map adds stops connected through the configured cycling-routing service. Routing preferences influence new or explicitly recalculated legs: prefer paved roads, mixed roads/trails, or mountain-bike trails. A preference expresses what the rider wants; it does not prove what surface is actually present. Changing it does not unexpectedly reroute existing work.

Straight-line mode permits manual tracing where a network connection is missing. A failed routing request offers an explicit manual connection. Such a connection has no verified surface information.

Available editing actions include:

- Drag a waypoint or the line to reshape the route; insert a waypoint into an existing leg.
- Select a waypoint to open actions, rather than deleting it on click.
- Use **Route back here** to revisit an earlier location from the current finish while retaining the original traversal.
- Reverse the route, open or close a loop, hide waypoint dots, or clear with confirmation.
- Undo/redo route and annotation edits, including keyboard shortcuts.
- Search for an address/place or use the device's location with permission.
- Change the map theme, show 3D terrain, rotate the camera or fit the complete route.

Normal wheel/trackpad and double-click zoom are supported without a modifier key. A double-click does not add a waypoint. Interface controls are isolated from map placement. Saved geometry opens without being recalculated merely because the editor was reopened.

## Alternatives for different riders

Duplicating A creates an editable B while retaining the original. A variant can be shorter, skip a climb, follow different roads or finish somewhere else. Comparison mode displays alternatives together with their distance/climbing differences and individual appearances.

For a more local change, **Draw alternate from here** starts a branch from an existing waypoint or line. The organizer draws the diversion and rejoins an existing part of the route. Shared segments and branch assignments are represented in the route document rather than treating every option as an unrelated file.

The complete document and all its variants save together. Appearance, routing preferences and circuit lap counts belong to their variants. Annotation controls specify which variants a section or marker applies to. The current save limits include 12 variants and 50 routing stops per variant; shape and payload sizes are also bounded. These are Retki's limits, not a promise that every external provider accepts an unlimited request.

## Elevation, sections, climbs and descents

The full-width elevation profile connects the shape of the ride to the map. Hover, touch or keyboard inspection reveals distance, height and estimated grade while highlighting the corresponding map position. Zooming the profile inspects a distance range without cutting or rerouting the actual route. The visible range has its own ascent/descent totals, and Reset restores the whole profile.

Heights come from supplied GPX/provider data or terrain estimates. Missing coverage produces an explicit unavailable state with retry instead of an invented flat profile. Grade is estimated over a distance window to reduce adjacent-point noise. Data quality and sampling resolution still affect short or subtle hills.

Sections are created through the elevation workspace: select a distance range, give it a type and adjust its details. This supports effort zones such as social pace, tempo, race effort or sprint, as well as custom types and colors. Sections can have edited boundaries, labels, styling and variant scope. The Sections panel manages the saved ranges and type definitions; there is no competing map-click section-creation flow.

Detected climbs and descents have inspection lists and independent map toggles. Climbs are highlighted in orange and descents in blue, with length, elevation gain/drop and average grade. Selecting one links its map and profile range. The configured detection threshold requires **at least 1 km and at least 3% average grade magnitude**. Smaller or gentler rises can still appear in the profile without being listed as climbs. Noise filtering tolerates small interruptions; the result remains an estimate rather than a surveyed classification.

Climb entries also show estimated maximum gradient alongside the average. Descents show the steepest estimated downhill gradient. These use sustained 100 m windows with spike filtering, rather than the most extreme pair of elevation points, and are available in the builder and public preview.

## Gravel and surface information

Surface detection is implemented. BRouter surface tags appear as each routed leg arrives, without a second analysis request. Unchanged tagged stretches stay visible while editing other parts. When native coverage is incomplete, a bounded background analysis uses available provider/OSM surface tags after editing pauses. The interface groups results into **Paved**, **Unpaved** and **Unknown**, with a distance breakdown and optional unpaved highlighting. Detailed material tags such as gravel, compacted and dirt stay stored in the report. Detected unpaved ranges can also be added as sections. Technical MTB difficulty is separate from surface material and is not currently classified by the application.

Analysis is tied to the exact geometry. Unchanged reports can be reused; editing the path invalidates stale results. Manual/unrouted geometry is not silently presented as verified. Failed checks offer an explicit retry instead of repeatedly hammering the provider. Surface analysis does not move the route or consume an undo step.

Unknown means unknown: a road class alone is not treated as proof of paving. Missing tags, stale mapping and imperfect matching remain possible. Automatic detection does not confirm current conditions, public access or rideability. Decorative line textures were removed so factual surface cues have a clear purpose.

## Stops and appearance

Annotation markers identify regroup points, cafés, food, water, repairs, first aid, hazards, toilets, parking, lodging, viewpoints and photo stops. They support names, notes/category-specific fields and variant assignment. A marker describes a place on the ride; adding one does not automatically reroute the course through it. Some on-map marker glyphs still need visual refinement.

Route appearance exposes only the active variant's route and outline colors. Line width and label settings remain supported in saved routes without adding controls to the builder. Color controls include presets, hex entry and a custom picker. Every route uses a solid line; gradients and route-line animation have been removed. Each variant keeps its own style. Direction symbols indicate travel direction on the map.

Climbs and descents have dedicated controls. Surface detection runs automatically, with detected unpaved textures shown on the map; its settings and diagnostics are hidden from the builder. The generic route-review panel was removed because its heuristic warnings and repeated summaries added clutter. Routing failures retain their retry actions. There is no automatic safety or road-access certification.

## Circuit laps, imports and downloads

A repeated circuit can sit inside a larger route: ride to it, complete the chosen laps, then ride onward or finish there. Draw one complete lap, choose **Choose circuit on map**, and click where the loop starts and finishes. The builder highlights the lap before you set its total repeats. Distance fields and the elevation profile remain available for adjustments. The approach and onward journey happen once. Circuits can be named, adjusted or removed; variants can use different lap counts. A closed route can also repeat in its entirety through the separate whole-route lap control.

Geometry stays stored once, so adding laps does not multiply routing or surface requests. Distance and climbing totals include repeats. A route-colored band outlines each repeated lap; its start/finish ring and named lap-count badge identify the junction. Clicking the badge frames that circuit. The elevation profile marks the circuit range and lap count, while the surface breakdown describes the physical path with circuits shown once. Circuit settings show distance per lap and repeated total. Save/reopen preserves the settings, and both GPX exports expand the actual repeated track. Up to eight non-overlapping circuits and 50 total laps per circuit are supported, subject to a 200,000-point export bound. Invalid or disconnected circuit ranges need repair before saving/exporting.

GPX import preserves supplied geometry and heights. Imported shapes remain protected from automatic reshaping unless explicitly unlocked for editing. Builder and public downloads export the selected variant. GPX support should not be confused with direct device synchronization or verified support for every computer's interpretation of markers, cues and other metadata. Real-device checks remain a launch task.

## Saving and recovering work

Browser-local drafts protect unfinished work. A new route starts empty and offers an explicit restore/start-fresh choice when an unfinished draft exists. Existing-route drafts are scoped to the route and checked against its saved baseline. Undo history belongs to the editing session; it is not permanent server history.

Server saves use revisions to reject stale overwrites from another tab/device. The editor retains conflicting work and offers saving a new route. Retrying an interrupted first save does not create duplicate routes. Unsaved edits warn before navigation, and edits made while a save is pending remain unsaved until saved again.

This is conflict protection and local recovery, not simultaneous collaborative editing or a complete version-history system. Saving is still necessary to retain the work across devices.

## Experimental and future capabilities

| Capability | Current status |
| --- | --- |
| Ordinary 3D terrain | Available map presentation control |
| Animated 3D route flyover | Implemented behind a feature flag; off by default. Play/pause, restart and seeking; one physical lap; camera restores on close |
| Guided, step-by-step planning | Planned; no shipped destination-by-destination approval flow |
| Language-based edits to an existing route | Separate experiment; not a standard product feature |
| Strava route import | Planned; no linked-account bulk importer currently available |
| Turn-by-turn cues, direct cycling-computer sync | Not current release capabilities |
| Premium routes, race planning, sponsor connections, photo sales | Long-term ideas; no commerce or race-management implementation |

The flyover is an accelerated preview, not navigation or a travel-time prediction. It uses map terrain tiles and therefore still has provider usage costs.

Retki does not have Strava's activity-derived popularity/heatmap dataset. Routing depends on the configured engine and mapped network. There is no basis to promise worldwide routing quality identical to Strava, or guaranteed quiet/scenic roads.

## Performance, security and deployment

The implementation favors a small operating footprint: one Go application, PostgreSQL and Redis, with a Render deployment blueprint and deployment/onboarding documentation. The builder and public previews share their map renderer instead of maintaining separate drawing implementations.

Routing recalculates changed legs, surface analysis reuses geometry-keyed results, stale requests are cancelled, and external calls have timeouts and bounded retries/concurrency. Profile work is cached and bounded for long routes. Route-library thumbnails are lightweight local outlines, not a separate interactive map or paid static-map call for every card.

Search uses database indexes and coordinate-aware queries. Public date paging is cursor-based, and collections/map responses have explicit limits. Not every list has full pagination: some management/discovery collections currently use safety caps and will need pagination before growing beyond them. These measures reduce waste; actual production capacity still needs measurement on the chosen hosting plan. There is no speculative event bus, extra job service or AI API dependency in the normal editing path.

Management actions require authorization. Email-code authentication, protected sessions, centralized rate limits, server-side validation and save-conflict checks are implemented. Server credentials belong in environment configuration, outside browser bundles and source control. Mapbox's browser-visible public token is intentional and should have appropriate scope/domain restrictions. An external routing or surface provider receives the geometry needed to process a request; a private Retki route is not necessarily processed entirely on Retki's own infrastructure.

CI, health/readiness checks, optional telemetry, release checks and backup/restore tooling exist. Their presence does not activate hosted monitoring, off-host backups or alerts automatically. Before public launch, the remaining work includes real-phone/device checks, representative road/gravel corridor review, production provider arrangements, hosted backup retention/restore verification, alert configuration and performance checks on the actual Render plan.

## Further reading

- [Route-builder guide](route-builder.md): detailed controls and behavior.
- [Roadmap](route-builder-roadmap.md): planned work and product experiments.
- [Launch readiness](launch-readiness.md): verified evidence and remaining release gates.
- [Onboarding](onboarding.md) and [Render deployment](deploy-render.md): running and deploying the application.
- [Operations](operations.md), [database performance](database-performance.md) and [routing architecture](routing-architecture.md): technical decisions and operating limits.
