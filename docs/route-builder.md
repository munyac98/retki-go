# Route builder

See the [phased route-builder roadmap](route-builder-roadmap.md) for the delivery sequence, guided planning concept and remaining UX work.

Open the ride's **Routes** tab to draw a route or edit an existing drawn route. The route name is editable at the top of the drawer in both Build and Customize. Enter or leaving the field commits an undoable rename; Save persists it along with the route. Escape discards an uncommitted name edit. Variant names remain separate, explicitly labeled names for the group options.
Save route stays in a persistent drawer footer in Build and Customize; settings and routing preferences scroll above it. Save progress and errors remain visible there, and the action is disabled while saving or when the route is empty.
Saving also displays a prominent notification over the map. Success changes the button to **✓ Saved** and leaves a green confirmation in the footer; the notification dismisses after eight seconds. A new edit clears the saved confirmation. Errors remain in the notification until dismissed or retried, with a persistent footer indicator. Changes made while a save is pending receive an explicit reminder to save again.

**Draw a route** always opens an empty map. If this device has an unfinished new route for that ride, choose **Restore draft** or **Start fresh** before editing. Opening the empty editor does not overwrite that draft. Clearing an unsaved route removes its local draft, and saving it clears the new-route draft slot. Drafts for an existing saved route remain scoped to that route and can recover automatically when its saved baseline still matches. Local recovery is not server-side version history.


The builder uses The Mapper's engine, editor and renderer. The [parity inventory](mapper-parity.md)
records what moved across and what remains separate work. The [competitive audit](route-builder-competitive-audit.md) compares eight major planners and lists 152 detailed capabilities, gaps and proposed priorities.

## Build and edit

**Build** contains drawing modes and variants. Click open map space to extend
the route. Click or tap a waypoint to open its actions; selection never removes
it. Drag points or the route line to reshape the path. A line click opens its
context menu, where you can insert points, place markers and edit existing sections. On an open route, choose **Route back here** on an earlier line, section or waypoint to append a new stop at that location. This extends from the current finish, preserving the earlier visit and its path; it follows the selected routed/manual drawing mode. **Insert waypoint** still reshapes the earlier leg instead.

Waypoint dots use routed leg endpoints so they sit on the road even when the provider snaps the requested location. Dragging preserves the grab offset, and a moved dot stays at its new position while routing catches up. Requested stop coordinates remain editable and are preserved in the saved document. New sections are created exclusively from the elevation profile.

**Follow cycling paths** uses the configured Go routing provider. **Draw straight
lines** traces a missing trail manually. A routing failure offers an explicit
manual connection. Manual segments have no verified surface classification.
Routing caches legs and recalculates changed legs. A point's menu can recalculate
the next leg explicitly. Existing saved geometry opens without rerouting.

**Routing preference**, under Drawing mode in Build, applies to the active variant. It chooses preferred roads, rather than labeling the route’s actual terrain. New and explicitly recalculated legs
use that routing preference; existing geometry stays intact. Other variants keep
their preferences. Reverse, open/close loop, point visibility, undo/redo and
confirmed clearing are in the toolbar. Cmd/Ctrl-Z and Cmd/Ctrl-Shift-Z use the
mapper's command history, including variant and annotation edits. Undoing a
waypoint change restores its matching calculated geometry immediately; redo
restores the same segment IDs and shape without another provider request when
that geometry is complete. Late routing replies cannot overwrite an undo.
History retains up to 100 actions in memory and clears when the document is replaced.

## Circuit laps

A circuit can sit **inside** a route: ride to it, complete several laps, then ride onward or finish at its exit. Draw the approach, one complete circuit and any onward leg once. In Build → Circuits, choose **Add circuit from profile**, select that one-lap distance range on the elevation profile (or enter From/To), name it, and choose its total laps. Four means four total laps, including the one already drawn. Elevation heights are optional: distance entry works without them.

The selected range must be at least 50 m long and return within 20 m of its starting point. Up to eight separate, non-overlapping circuit ranges are supported. Select a circuit's name to adjust its range/name/count, edit its count inline, or remove it with its trash icon. Removing a repeat leaves the drawn lap intact. Undo/redo includes these changes.

The approach, connections between circuits and the onward leg happen once. Distance and climbing totals include every repeated lap and any small endpoint-snapping joins. Both builder GPX and public GPX downloads expand the actual ridden track, preserving available heights. A marker such as **Park laps ×4** identifies each circuit on the builder and public map. The elevation profile and surface distances show the physical path with each circuit once; the profile labels this explicitly so range editing remains unambiguous. The experimental flyover also follows the physical path once.

For a route consisting entirely of a circuit, **Whole-route laps** remains available after closing the loop. Use embedded circuits or whole-route repetition, rather than nesting the two. Whole-route counts are 1–50; embedded circuits use 2–50. Opening a whole-route loop temporarily uses one lap and closing restores its count.

Counts/ranges are per variant. Copies inherit their source's settings and can then change independently. Save/reload preserves everything. Ranges attach to route segments: if an edit removes their anchors or breaks a circuit's closure, the Circuits controls explain that it needs repair or removal. Save/export validation rejects invalid circuits instead of exporting an unintended route.

The entire expanded GPX is bounded to 200,000 points; detailed routes may require fewer laps. Geometry stays stored once, so changing lap counts adds no routing, elevation or surface-provider requests.

## Experimental 3D preview

The `route-3d-preview` feature flag gates a shared, lazy-loaded flyover on builder and public maps. It defaults off. Set `ROUTE_3D_PREVIEW_ENABLED=true` locally or target the LaunchDarkly flag; Render's blueprint keeps the fallback off. This is separate from the ordinary **3D terrain** view.

Open **3D preview**, then Play. Pause, Restart and the progress slider control the camera; dragging the map pauses playback. Close or Escape restores the prior camera and terrain. A changed shape/variant stops playback; a hidden browser tab pauses it. It previews one physical lap regardless of the lap count. Animation is capped at about 30 updates per second, makes no routing request, and begins only on explicit play/seek. Terrain tiles load on demand through the existing map provider and still count toward provider usage. The flyover is an accelerated overview, not navigation or an accurate travel-time estimate.

## Variants and alternate branches

Use **Create route variant**, then **Duplicate variant** to make an editable option.
Each variant can share roads, diverge, or finish elsewhere. The map tabs switch
the active variant. Enable comparison to see other options, their colors,
distance/climbing differences and copy lineage. The variant panel supports names,
comparison styles and removal.

For a shorter diversion, click a waypoint or route line and choose **Draw alternate
from here**. Click shaping points on open map space, then a later waypoint or
route line to rejoin. The mapper stores shared segments and branch assignments;
comparison overlays can apply an existing branch to another variant.

**Save route** saves the complete document and all variants atomically. The first
variant remains the default public geometry when another variant is active.
Previously independent routes remain in the library and are not inferred into
variant families. Supported save limits are 12 variants, 50 stops per variant,
10,000 points per flattened variant, and a 1 MiB request. The full graph also has
bounded coordinates, depth, nodes, sections, markers and annotation types.

Unsaved changes recover in the same browser and route when the server document
has not changed. Browser storage is optional and never blocks server saves.
Save to retain variants across devices. History is local to the editing session.

## Customize

**Customize** contains route appearance, marker editing,
surface checks and GPX import/export. Choose solid colors or gradients, edit
gradient colors/repeats, and control map labels. Texture cues are reserved for detected gravel and off-road surfaces;
there is no manual line-texture picker. Older decorative tiles remain stored
for compatibility but are hidden in the builder and public preview. Route appearance is the only editor for the active variant’s color, gradient and line width. Build’s variant controls provide a Customize appearance shortcut instead of a second set of style controls.
Color, width and gradients stay with that option when switching,
saving and reopening; editing B leaves A unchanged. Choosing a color switches
the line back to a solid fill. Animation is a single route-wide setting under
Route appearance: all gradient variants share its toggle, duration and phase.
Solid variants remain solid, and changing one color does not disable animation
on other variants. Older mixed animation settings normalize to the saved
route-wide setting when opened.

Click a color swatch to choose a preset, enter a six-digit hex value, or open
the custom color picker. Escape dismisses the palette and returns focus to the
swatch. Color adjustments within one palette session form one undo step. Trash
icons remove individual gradient colors, markers, section types or variants;
their tooltips name the item. Gradients always retain at least two colors, and
section types in use cannot be deleted. Dotted and dashed lines retain their
gaps through the contrast outline and shadow, including comparison variants.
The recovery message sits inside the drawer; it does not cover map guidance.

Uploaded sprite assets need durable storage and are not exposed by this integration.

Use custom annotation types for effort zones or other sections. Open **Sections** in the elevation toolbar to manage saved sections and their types. Edit type names and colors there, or remove an unused type with its trash icon. Types used by any variant are protected from deletion. Choose the type in the profile section form; there is no separate map drawing or automatic new-leg section mode. Sections use
anchors on the path; their boundaries can be dragged, and their labels, styles
and variant scope can be edited in the profile-side Sections panel. Selecting a saved section highlights its range in the chart. The map’s Edit section action opens this same panel. Markers include regroup, café, food, water,
repair, first aid, hazards, toilets, parking, lodging, viewpoints and photo stops.
Their menus support structured fields and assignment to selected variants. The stop editor uses category icons, places the custom name first, and stays above the map controls and drawer. Menus fit within the map area and scroll independently on smaller screens; Escape or the close button dismisses them. Map marker glyphs themselves still need the icon treatment tracked in the roadmap.

Map themes and 3D terrain change presentation. **Fit route** frames the path.
Wheel/trackpad scrolling and double-click zoom normally, without Cmd/Ctrl.
Scrolling the settings drawer stays within the drawer. Single map clicks wait briefly for the double-click gesture before
placing a waypoint. Double-clicks never add points or request a route; panning,
zooming and context menus cancel pending clicks. The
interactive elevation profile spans the bottom edge on desktop and mobile.
Elevation comes from imported/provider heights or Mapbox terrain coverage. Saved routes frame automatically when the style is ready, including animated routes; recovered drafts use their own geometry. Routine edits preserve the camera. A recovered draft can reuse saved heights only on exactly matching legs. Missing terrain heights show loading, then a retryable unavailable state; Retry elevation frames the route and makes a bounded attempt. Terrain estimates require coverage of all selected samples and never fill missing ends with invented flat heights. These estimates have limited sampling resolution and do not guarantee short-climb accuracy.

The profile toolbar keeps **Zoom**, **Section**, **Climbs** and **Grade** together. Hover, touch or focus the chart to inspect distance, height and estimated grade. Grade uses a window of up to 200 m (at least 50 m); it does not use noisy adjacent-point gradients. Choose **Zoom**, then drag either direction to inspect a smaller distance range. Axes and ascent/descent totals describe the visible range, and **Reset** restores the full route. Zoom never crops or reroutes geometry. Left/Right and Home/End inspect the chart; +/− zoom around the inspected distance, and Escape cancels an active gesture.

**Grade** optionally colors the chart with an explicit legend: downhill below −3%, gentle −3% to below 3%, uphill 3% to below 6%, and steep uphill 6% or more. Colors use the same estimated distance-window grade as the cursor; they do not change saved route styling. The view toggle survives section/zoom changes on the current geometry.

In the builder and all public route previews, hover an active route leg on the map to inspect its distance, height and grade in the chart. Pointer work is limited to one animation frame and the hit-tested leg; no routing request or camera change occurs. Moving off the route clears the cursor. A zoomed chart does not jump or clamp an out-of-view map location to the wrong endpoint. At exact overlaps, the hit-tested leg is used; a repeated traversal of the same leg resolves to its first active occurrence, pending a dedicated pass chooser.

**Climbs** and **Descents** list estimated sustained uphill and downhill stretches of at least 1 km and 3% average grade; both minimums must be met. Descents show positive metres of drop and negative average grades. The same cached detector and noise filtering handle both directions, using existing heights without provider requests. A distance-based three-sample median rejects isolated height spikes over 8 m while preserving ordinary summits. Flat approaches are excluded. If a candidate falls below 3%, detection searches the entire ascent for its longest sampled section meeting both minimums. Short steep edges cannot hide a qualifying core behind gentler stretches. Internal rests remain included. This search is linear in the bounded analysis samples. Brief flatter sections and small dips stay within one climb; a descent of 8–15 m (scaled to the climb’s rise) or 500 m without a new high ends a candidate. **Show climbs on map** and **Show descents on map** independently toggle detected stretches in both builder and public preview: orange for climbs, blue for descents, with white outlines, endpoint dots and numbered average-grade labels. Use the profile's Map climbs / Map descents buttons, or the checkbox in the corresponding list. Narrow screens allow the profile tools to scroll horizontally. Closing the list keeps the highlights visible. Switching variants updates them; routes without sustained climbs disable the toggle. It does not change geometry, saved appearance or camera position, and makes no routing request. Select a climb to highlight it on the map and zoom its elevation range. On phones, selecting a climb closes the list to expose the map. Detection samples every 25 m, coarsening for very long routes to keep work bounded at about 6,000 samples. This is not a climb category or a guarantee that shorter ramps are easy. Missing heights produce no fabricated climb list.

Use **Select section** in the profile toolbar to drag a distance range in either
direction, or enter From/To distances directly. The selected road is previewed
on the map before saving a section. Its distance, ascent, descent and net average grade appear in the section form. Starting a section while the profile is zoomed uses the visible range; changing that selection does not alter the route geometry. Choose a section type and optional name,
then **Add section**. This is one undoable action and does not reroute or change
geometry. Cancel or Escape removes the preview. Switching variants or changing
the path clears the selection so it cannot be applied to a different route.
Ranges must span at least 1 metre and stay inside the active path. Distance fields trim unnecessary zeros (`0`, `5`, `0.425`) while retaining metre precision. Without heights, the profile area still offers Add section, Manage sections and distance entry, with elevation metrics marked unavailable. If heights arrive during entry, the form is preserved for the same route geometry.

Climbs, descents and surfaces have dedicated controls. There is no generic route-review score or safety verdict. Routing failures are shown beside the editing controls with retry actions.

GPX import preserves imported geometry in a locked state until explicitly
unlocked. Export uses the current variant. Files larger than 5 MiB are rejected
before parsing. Public previews use the same renderer and complete saved document;
their GPX download selects the displayed variant.

Climb entries show average grade and estimated maximum grade; descents show average grade and the steepest estimated downhill grade. The maximum/steepest value uses a 100 m window within the detected stretch, sampled with the detector's bounded distance step and isolated-spike filter. Downhill values are negative. These values are shared by the builder and public preview, cached with elevation analysis, and require no additional provider calls. They do not change the 1 km / 3% detection thresholds or promise the steepest instantaneous ramp.

## Surface estimates

The map and summaries use three categories: **Paved**, **Unpaved** and **Unknown**. Gravel, compacted, dirt and other explicitly unpaved materials share one overlay; adjacent spans in the same category merge for display and section creation. Rough paving remains paved. Detailed provider classifications remain in the saved report rather than cluttering the interface. Surface material alone does not establish technical MTB difficulty. Explicit MTB difficulty tags are not yet preserved or displayed by this integration.

Surface tags returned with a BRouter routing leg appear immediately, without a second provider request or debounce delay. A bounded browser-local cache retains exact tagged edges on unchanged parts while editing; newly shaped edges stay unknown until evidence exists. Complete native coverage is assembled and saved as a geometry-keyed report locally. Unknown entries cannot erase explicit cached tags. Valid saved reports are reused and seed that same edge cache.

When native coverage is incomplete, surface checks run automatically after editing pauses, using the authorized Go endpoint. The first remote check waits two seconds; remote background checks start at most once every 15 seconds. Local report assembly does not consume that cooldown. Changing the shape or variant cancels stale work, while routing-status or height-only updates do not clear current highlights. Failed checks wait for **Retry surface detection** or a new shape; **Refresh surfaces** reuses available native evidence or requests a remote check. Automatic report updates do not consume an undo step. Checks
leave route geometry intact, map the result to anchored spans, and save the report
with a geometry fingerprint. Edits invalidate stale reports. Manual segments
remain unknown. Gravel, compacted ground, dirt/path, paved, rough pavement and
unknown remain distinct estimates from map attributes rather than field surveys.

Surface checks use OpenStreetMap tags from the configured BRouter service by default.
They reuse surface data returned during routing before requesting a match. Imported
or other-provider shapes use one bounded matching request; only closely matching
edges are classified. Unmatched, ambiguous and untagged spans stay unknown. Gravel,
compacted, dirt, paved, rough pavement, broadly tagged unpaved and unknown remain
separate. A missing tag never becomes an assertion that a road is paved.

Checks send the route shape to the configured routing service, including private
routes. Use a provider appropriate for production traffic and privacy. Optional
`SURFACE_ANALYSIS_URL` replaces this with an approved Valhalla `trace_attributes`
service; no additional public demo is enabled. The browser receives neither the
service URL nor server credentials. Source and check time are shown publicly.
The underlying BRouter message format is documented in its
[GeoJSON formatter](https://github.com/abrensch/brouter/blob/master/brouter-core/src/main/java/btools/router/FormatJson.java).

Surface analysis has six requests per minute per user (burst two), two provider
slots, bounded geometry/responses and a 32-entry, 24-hour cache. Interactive routing
has four aggregate slots per web process and an 8 MiB response limit. Busy or
failed checks leave the route unchanged. Debouncing, cancellation, one attempt per unchanged shape and the 15-second background cooldown prevent continuous full-route requests. Manual geometry is not automatically matched.

## Save conflicts and interrupted saves

Every editor update sends the revision it opened. PostgreSQL compares and updates
that revision atomically. A stale save returns 409; missing revisions return 428.
The editor retains the work and offers **Save as a new route**. An older local
draft discovered after reloading requires an explicit choice: restore it for a
copy/export, or use the latest saved route. One tab must not clear another tab's
different draft. Renamed editor URLs still resolve through their stable suffix and
redirect to the current name; ambiguous suffixes are rejected.

First saves have an idempotency key: retrying the same request returns the original
route. Reusing the key with different content, or after the route was edited,
returns a conflict. The client prevents overlapping saves and warns before leaving
with unsaved work. Editing during a pending save leaves the newer edits unsaved.
History and drafts remain browser-local; this is not collaborative editing or
server-side version history.

## Development

See [onboarding](onboarding.md) and [mapper integration](../web/mapper/README.md)
for configuration and the deterministic frontend build. Verify waypoint selection
versus dragging, branch creation, undo, graph/style save and reopening, theme
restoration, public preview/GPX, surface invalidation and narrow screens. Stub
routing responses for interaction checks to avoid external routing charges.

The elevation profile spans the bottom of the builder. Its header shows total
ascent and descent, with distance and elevation axes below. Hover or touch the
chart to inspect distance, height and grade and highlight the matching point on the
map. Focus the profile and use Left/Right arrow keys to move between samples.
The chart resizes without stretching its position dot. Elevation analysis is cached for the current geometry, cursor/range lookups use a distance index, and large paths retain
per-pixel elevation extremes to keep rendering bounded. Missing elevation data
shows an empty state rather than a fabricated profile.

Direction symbols use compact filled shapes with restrained spacing and no
heavy default halo. The mapper draws them as signed-distance images that stay
aligned with travel direction when the camera rotates. Legacy routes receive
160-pixel default spacing when opened; saved custom size/spacing/halo settings
remain unchanged. All public previews now use the same renderer and direction treatment as the builder.

## Route library previews

Route cards include lazy-loaded, north-up route outlines with start/finish
markers. These are locally generated Mercator thumbnails, not street maps:
route geometry never goes to an external thumbnail provider, and the list does
not create a Mapbox instance for every card. Thumbnail output is bounded to
about 1,536 vertices. The route list remains metadata-only; each visible image
uses one authorized geometry-only read, without loading variant documents.
Images revalidate privately with a geometry ETag, so edits update their preview.
Routes without geometry show a placeholder. Clicking a preview opens that
route's edit page. Map guidance and SDK controls do not place routing points.

## Assign a route and plan dates

In **Schedule**, repeats and individual dates accept several **Expected terrain**
choices. Road, gravel and MTB trails describe the planned ride, not a measured
surface report or a routing profile. Editing a date preserves every selected type.

Choose a route by searching its name and checking the local outline, distance and
climbing. The picker reads metadata already on the page and lazy-loads private
SVG outlines; it does not start map instances or call the static-map API. Native
selects remain available without JavaScript. A date has one assigned route, with
that route's own A/B variants available to the public. Separate library routes
are no longer presented as a second set of public choices. Existing legacy
alternative assignments remain stored until an organizer saves that date's route
assignment; saving replaces them with the selected route.

Meeting-point and address fields offer Mapbox geocoding suggestions when a public
Mapbox token is configured. Choose a result to confirm its coordinates. Address
edits clear the previous pin immediately; requests are debounced, abortable and
cached within the form. Manual entry and the existing server-side fallback still
work when JavaScript or place search is unavailable. This is address/place
geocoding; it does not promise a complete business/POI directory.

Future dates are grouped into collapsible months with the year shown. Open a
month to edit, cancel or restore a date; those actions do not alter the repeat.
On the public ride page, route variants switch in place using the
loaded document, updating the map, elevation, metrics and GPX link. The URL stays
shareable and browser Back/Forward restores the choice without a page reload.
Geometry-only routes and stored variant paths use the same input adapter and mapper as complete documents; there is no separate public fallback renderer.

Public ride dates are a six-date picker grouped by month and year. Earlier/Later
uses validated `(date, exact start time, ID)` cursors and a seven-row database
limit, with one indexed existence probe for the other direction. It does not use
OFFSET or load the full recurring horizon. The selected departure is loaded
independently, so shared dates beyond the picker page remain accessible. New links
include `date_id` to distinguish multiple departures on the same day; existing
`date=YYYY-MM-DD` links still resolve the first departure that day.

With JavaScript, paging fetches only the date-picker HTML and preserves the map,
selected departure, variant, scroll and browser history. These requests bypass
route geometry loading. Native earlier/later links work without JavaScript.
Calendar subscriptions retain their existing separate date-loading behavior.

## Change a repeating series in bulk

A repeat materializes matching departures up to 18 months ahead. Set **Last date**
when creating a finite series; leaving it empty creates an ongoing repeat.
The repeat list shows its title, cadence and date bounds.

**Edit repeat → Update future dates** applies the title, time, route, expected
terrain, meeting point and notes to future dates still following that repeat.
Past dates and individually edited dates stay unchanged. Existing matching dates
keep their IDs and links; changing recurrence bounds removes only inherited
future dates that no longer match and creates missing matching dates. Advanced
week-of-month filters and undisplayed pace/distance/climbing values are preserved.

**Remove repeat** opens an inline explanation before the removal button. It stops
generation and archives future inherited dates together. Past dates and individually
edited dates remain; they are not silently swept into a bulk operation. Dates that
were edited separately must be reviewed separately.

**Customize** starts with route appearance, followed by markers, surface detection and GPX import/export. Sections and their types live beside the elevation profile. Appearance opens by
default: choose a color style, edit its solid color or gradient colors, adjust the
gradient pattern, then shared animation and map labels. The solid-color picker is
shown only for solid lines, so it cannot accidentally replace a gradient while
editing its stops. Animation remains one setting across all variants.


### Route browsing and place search

The route library has route-shape previews with elevation when available, name search, activity/distance filters,
and name/distance/climbing sorting. Search, filters, and sorting run on the server across the whole library, with
12 routes per page and Previous/Next links that retain the filters. Search updates after
300 ms without typing; ride-type filters and sorting apply immediately. Distance uses minimum/maximum kilometre
sliders with exact numeric inputs; a blank maximum means no upper limit. Slider movement
is debounced, and releasing a handle applies the range. Distance bounds are inclusive
and remain in pagination links and browser history. Stale
requests are cancelled. Inputs keep focus, the page stays in place and Back/Forward
restores the search. Failed requests retain previous results and offer a retry. Native
GET submission still works without JavaScript. Single-page libraries hide pagination;
empty libraries and searches with no matches have separate messages. Geometry is
not loaded for these metadata queries. Successful
builder saves invalidate restored library pages, including returning with Back.
The **Import GPX** menu keeps upload fields out of the card grid. Cards show named
routes, activity and variant badges, distance, climbing, and scheduling usage.
Download and archive icons have accessible names. Importing into an open builder
is a separate action that replaces that document's geometry.

Builder place suggestions appear after 300 ms without typing, starting at three
characters. Five suggestions are shown; new input cancels stale requests. Arrow
keys and Enter select a suggestion; Escape dismisses them. No response cache is
used: Mapbox temporary geocoding forbids caching. Permanent storage requires
`permanent=true` and an eligible Mapbox account; do not enable it without checking
account costs and storage rights. See [Mapbox's storage rules](https://docs.mapbox.com/api/search/geocoding/#storing-geocoding-results).

Variant tabs use names rather than generated letters. Existing letter prefixes
are hidden for presentation without changing saved IDs. **Customize** opens
the active variant's appearance controls. Public route pages
put the map before meetup details, omit shaping points, and retain start/finish
and route annotations. Climb/descent lists open over the map; selecting a visible
climb or descent opens the same inspector with distance, rise/drop, average grade,
and estimated steepest 100 m grade. Selecting another updates the highlight and
frames it clear of the inspector. Closing or pressing Escape returns to the full
route. Detection thresholds are documented here rather than shown in the inspector. Surface estimates follow the elevation profile;
the summary uses plain labels without route-colour dots or provider/date copy.
Optional **Slope** colouring adds matching area shading and a thicker line for
Downhill, Gentle, Uphill, and Steep bands. Hovered samples spell out uphill or
downhill rather than requiring riders to interpret a signed percentage.


## Maintenance cleanup (October 2026)

Removed the generic Route review inspector, the Strava segment-URL attachment form,
and provider suggestion rankings that the configured single-route adapter did not support.
This does not remove saved variants or the planned Strava route importer. Existing external
references remain in saved documents; the removed form no longer edits them.

GPX tools and surface-request lifecycle now live outside the main builder component.
Route-library styles load only on its console page. Surface cancellation, delayed background
checks and explicit retries remain in place; no extra service or dependency was added.

The later canonical-document cleanup below replaces duplicate modern write
representations while retaining legacy reads and derived geometry caches. The map renderer and builder remain substantial modules;
this cleanup does not make them fully decomposed.

Public ride details omit empty statistics and duplicate distance/climbing when those
are already shown with the mapped route. Manual metrics remain available for dates
without a route. Ride type describes the organizer's intended activity, separate from
surface detection. Meeting information and directions remain; the redundant paid
static meeting-point thumbnail was removed.


### Continuous route animation

Gradient progress follows the full route, including shapes stored as disconnected
pieces. Comparison variants and branches also share progress across their own pieces.
Each route uses the existing shared animation clock and global duration setting;
segments do not restart the gradient. Gaps remain gaps in the map and saved geometry.

The renderer measures piece lengths while preparing geometry, outside animation
frames, and maps local progress into the route-wide range. Ordinary connected routes retain one gradient
layer. Split routes share one GeoJSON source and use a filtered gradient layer per
piece, because [Mapbox line gradients](https://docs.mapbox.com/style-spec/reference/layers/#line-gradient)
measure progress per feature and do not support data-driven gradient expressions.
Static gradients use the same continuous ranges. No routing or surface request is added.


### Save and draft ownership

The host bootstraps one `RouteSession`; it owns the saved route ID/revision,
creation idempotency key, in-flight save and local draft lifecycle. Encoding and
provider adapters are separate modules. New-route drafts require an explicit
restore choice. Drafts based on older revisions require a copy, including after
refreshing the page. Baselines store only ID/revision; older full-route baselines
remain readable. Edits made during a save remain dirty and are persisted under the
saved identity. Save success tracks the document actually sent, rather than later
edits. Local storage failure does not undo a successful server save.


### Canonical saved documents

New builder saves send one mapper document. The server validates its graph and
projects primary metadata, export geometry, circuit totals, annotations and variant
summaries. Version-2 envelopes store the shared graph without duplicate active-path
geometry or per-variant path snapshots. The frontend storage adapter reconstructs
the active editing view. Primary geometry columns remain derived read caches for
thumbnails and exports. Version-1/geometry-only records remain readable and migrate
when saved; there is no bulk rewrite. Metadata-only edits also update the canonical
document and projections together. Editing an uploaded GPX adopts the builder format.

The projection boundary preserves variants, reverse traversal, marker data, external
references, surface reports, circuit sections and supplied zero elevations. Stored
graph validation, revision checks, authorization and create idempotency still apply.


### Shared map visual modules

Editor and public preview import elevation analysis, profile controls, terrain sampling
and surface summaries directly from `web/mapper/visuals/`. The old global
`window.RetkiRouteVisuals` and standalone asset were removed. Shared interfaces describe
analysis samples, profile controls, terrain access and surface reports. Profiles expose
explicit destruction and selection clearing, with observer/listener cleanup on replacement.
The extracted modules retain bounded sampling, geometry-keyed analysis caching and
cancellation behavior; this change does not add provider requests.
