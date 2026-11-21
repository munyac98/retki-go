# Route builder

Open the home page to draw, save and share a route without an account. Saved
routes appear at `/routes`, where you can reopen, publish or delete them.
Guest ownership uses a one-year HttpOnly cookie; only its SHA-256 hash is stored
in PostgreSQL. The public sharing link grants viewing, not editing access.
Clearing or losing the cookie loses guest editing access. Signing in transfers
that browser's guest routes into the account, keeping their IDs and public links.

Use **New route** in the builder header to start again. Unsaved changes require
confirmation before the current draft is discarded. Local drafts aid recovery;
they are not server-side history or cross-device saves. **Fit route to screen**
uses the visible map area, including when the elevation panel changes height. Start
and finish use Font Awesome flag icons and labels; closed routes show a shared flag at
the shared start/finish point. Marker visibility hides these along with waypoints.

New routes start without a name. Enter one before saving; blank or oversized
names show an inline error, and Save opens the mobile controls and focuses the
field. An unnamed local draft can still be edited or given variants. Imported
and existing route names are retained.

Climbs are detected from elevation data, rather than road names: at least 500 m
averaging 5% uphill. Sustained descents still require 1 km averaging 6% downhill.

## Stops on shared routes

**Cafés → Find cafés & food** searches for cafés/bakeries and food within approximately
3 km of the route. Off-route distances are straight-line distances; the actual
cycling detour can be longer. Select **Add** to include a place in the route, then
save. Nearby search results are grouped into count markers; select a count to zoom
in, or select a place in the list to reveal its icon and popup. Search results that
were not added never appear on the public page. Larger result sets offer a name
or address filter; it narrows both the list and map without another search.

Saved café/food search uses OpenStreetMap by default. Its place attribution is
shown with the public stops list. Mapbox Search Box results are temporary-use
by default: enable `MAPBOX_SEARCH_STORAGE_ALLOWED` only when your agreement
explicitly permits storing those POIs. Permanent Geocoding eligibility does not
cover Search Box. [Mapbox Search Box restrictions](https://docs.mapbox.com/api/search/search-box/#search-box-api-restrictions-and-limits).

`OVERPASS_URL` accepts a comma-separated list of OpenStreetMap query endpoints,
tried in order. Public instances can reject requests or go offline; production
reliability requires a provider with an availability commitment or a hosted
instance. Choose endpoints that cover the routes you support. Incomplete provider
responses trigger fallback, are never cached, and total failures are logged with
the request ID rather than shown as an empty search.

Shared routes show **Stops along the route** below the elevation profile, ordered
by distance, with compact cards and map pins. Selecting a card brings the map
back into view and shows the
place's available address and business hours, without editing controls. Hours
are a saved snapshot, not live opening status. Older named waypoints remain
visible as generic stops. Automatically named drawing waypoints (such as
“Waypoint 1”) are excluded. Only stops in the selected variant are shown.

## Route appearance

**Line** shows a live stroke preview. Choose solid colour, multiple colours or
elevation, then fine, regular or bold weight. Colour presets show their actual
strokes; expand **Edit colours** for the individual colours. Changes apply to
the map immediately and support undo. The route name stays visible while switching between Route, Cafés, Line and
Play.

## Let’s race

**Play → Let’s race** runs a local what-if race with two to
six named riders. Set each rider's average moving speed in km/h and choose an
animal marker. Click a rider’s avatar to choose an animal or **Upload image**
(PNG, JPG, WebP or GIF, up to 2 MB and 2048 × 2048 pixels). Face images default
to a circle crop; turn it off for transparent artwork. Appearance controls also
include an independent **Marker size** slider (16–48 px,
default 24 px), which updates live without restarting the race. Every rider starts together and follows the same ride clock;
faster riders pull ahead and wait at the finish. In **Play once** mode, playback finishes when the
last rider arrives. **Loop continuously** restarts all riders together. Replay speed changes how quickly you watch, not the estimates.

Compare the whole active route by default, a saved section (when sections are
enabled), or **Custom distance** with a start and finish in kilometres. Invalid
or incomplete distances disable playback until corrected. Times and signed gaps are relative to the first rider. Speeds are
constant: the estimates do not model hills, weather, drafting, traffic, stops,
or how long someone can sustain an effort. These are not Strava segment records.

Public pages have the same **Let’s race** below the elevation profile.
Names, speeds, estimated times and gaps share one compact roster. Appearance
settings expand beneath the selected rider. Visitors can change names, speeds,
animals and custom images locally. Nothing is sent to the
server, stored with the shared route, or retained after reloading. Replacing an image,
removing its rider, or leaving the page releases its temporary image URLs. Changing the
route, rider names/speeds/animals, or selected section resets playback; size
adjustments preserve progress. Closing the comparison removes its markers.
Direction arrows are hidden while a race is running and restored to the saved
route preference when it pauses or finishes. Panning, zooming and scrolling
do not pause the comparison; leaving the browser tab still does. Public routes
show a compact on-map strip with play/pause, restart and elapsed time. Its
options menu holds replay speed, looping and **Edit riders**. Use **Watch
comparison on map** from setup to start watching. Reduced motion keeps the
time comparison available without animation. Music's feature flag is independent.

## Playback

Playback and Let’s race require `FEATURE_MEME_MODE_ENABLED=true` and a
server restart. The flag defaults off on builder and public pages. Disabling it
hides the controls and stops saved presentations from playing; saved settings
are retained so enabling it again restores them.

Creators configure the route's presentation under **Play**. Choose
an animal or custom image, playback speed, and optional YouTube clip, tempo,
beat alignment and camera intensity. Enable **Show this presentation on the public
page**, then **Save route**. Settings are stored with the route, including custom
images, and apply to all variants. Existing routes without settings stay unchanged.

Public visitors see the creator's saved presentation. **Memes on/off** lets each
viewer stop the animals, music and camera effects and hide the local comparison.
It keeps the ordinary route map, restores a standard hover dot, and never changes
the saved route. Turning it back on restores the creator's presentation and the
viewer's comparison settings. This preference lasts until the page is reloaded.
They have no animal picker,
upload, speed, tempo or camera settings. Visual playback starts automatically and follows the creator’s saved
once/loop choice. Reduced motion uses still artwork and disables autoplay/camera pulses.
Sound requires **Play with music**, which loads the creator's fixed clip in
YouTube's visible player. This is a playback gesture, not a settings editor.
Switching variants resets the presentation; leaving the tab pauses it.

Builder playback uses icon buttons for **Play/Pause**, **Restart**, **Play once**
(1), and **Loop continuously** (∞). Hover labels and accessible names identify
each control. The repeat choice is saved with the public presentation.
Direction arrows are hidden during playback on builder and public maps; pausing
or finishing restores the saved arrow preference. Speed ranges from
0.5× to 16×, defaulting to 4× (15 seconds per lap). Standard animals are 24px.
Custom PNG/JPG/WebP/GIF images support size, vertical offset, circle crop and
optional flipping. Static uploads are normalized to a small PNG; animated GIFs
retain their animation and a separate still frame. Files are limited to 2 MB and
2048 × 2048 pixels. Saved images become visible to anyone with the public route.
Replacement/removal releases temporary browser image URLs.

YouTube clips have a start time in seconds and a 5–120 second length. **Load clip**
previews the soundtrack in the builder; saving keeps the selection even when its
preview is collapsed. Music and the beat camera require
`FEATURE_MEME_MUSIC_ENABLED=true` and a server restart. The flag defaults off
on both builder and public pages. Music requires both flags; disabling only the
music flag leaves animals available when playback is enabled. Saved music
settings are retained. BPM and **Tap beat** are manual, not audio beat detection.
The camera kicks on each beat and releases quickly. Use **25 ms earlier/later**
to adjust alignment without changing the tempo or seeking the clip.
Public YouTube connections start only after the viewer chooses **Play with music**.
Videos that disallow embedding need a different URL.

The cat is original Retki pixel artwork. Other animals come from VS Code Pets;
credits and licenses are in `internal/web/assets/route-cursors/`.

## Draw and edit

The toolbar at the top right is always visible: undo and redo (⌘Z / ⇧⌘Z), reverse,
close or open the loop, fit the route, show or hide stops, and clear (click the
bin twice). It also shows distance and climbing. Basemap and 3D terrain live
under the layers button.

Click open map space to add stops. Select a waypoint to edit it; clicking does
not delete it. Drag a waypoint or the route line to reshape the path. The route
menu can insert a waypoint or extend an open route back to a previously visited
point. Double-click zooms without adding a stop.

Follow cycling paths for routed legs, or draw straight lines for a missing trail.
A routing failure offers a manual connection. Manual segments have no verified
surface. Changing routing preference affects new/recalculated legs, rather than
silently changing the saved route.


The route name stays at the top and Save route stays in the panel footer.
Saving shows progress, a success confirmation or a persistent error. Edits made
while saving remain unsaved and need another save. A new route starts empty;
choose Restore draft explicitly if this browser has unfinished work.

## Alternative routes

Duplicate a variant to make an independently editable option, then name it.
Switch with the variant selector; comparison shows other options in their own
colors. Saving stores all variants together. The first variant remains the
public default even when another is active in the editor.

For a diversion, choose Draw alternate from here on the route, add shaping
points, then rejoin later on the route. Shared segments remain shared. Previously
separate library routes are not automatically grouped as variants.

Appearance is stored per variant. The Style tab supports solid colours, multiple
colours and elevation colouring. Detected unpaved terrain has a separate overlay.

## Elevation and sections

The bottom profile follows the active variant. Hover or touch it to inspect a
location on the map. Dragging a zoom range also highlights it on the map. Releasing frames that
range on the map; Reset clears the highlight and restores the whole route.
Heights supplied by GPX are preserved; missing heights can be requested again.

Section controls are hidden by default. With `FEATURE_ROUTE_SECTIONS_ENABLED=true`,
create sections through Add section in the profile. Use Sections to edit names,
types, colors and boundaries. Selecting a section highlights its range. Types
in use cannot be deleted. Sections are rider annotations, not terrain evidence.

Drag across the elevation profile to zoom directly; Reset restores the whole
route. During the drag, the same range is highlighted on the map. Add section
still selects an annotation range instead of zooming.

Climbs and descents can be listed or highlighted on the map. Climbs require at
least 500 m and 5% average grade; descents require 1 km and 6% average grade.
Maximum grade is an estimate over 100 m. Builder list items include small
gradient-coloured elevation previews; selecting a climb or descent zooms its
profile and enables gradient colours.
A separate **Steep drops** warning flags downhill sections averaging above 12%
for more than 500 m, including sections shorter than 1 km. Selecting a warning
zooms the elevation profile and highlights that part of the map. These warnings
use elevation only and remain active while surface detection is disabled.
Select an item to frame it. Gradient colours distinguish downhill, gentle,
uphill and steep uphill sections. Estimates depend on elevation quality.

## Stops and surfaces

Markers cover café, food, water, regroup, repair, first aid, hazards, toilets,
parking, lodging, viewpoints and photo stops. Select one to name it, fill its
details or choose which variants use it.

Surface detection and highlighting are disabled by default while accuracy is
being reviewed. Saved surface data is retained. Set `FEATURE_SURFACES_ENABLED=true`
to re-enable it for testing. When enabled, detection runs after editing pauses and reuses supplied
routing tags. Gravel, compacted, dirt and other explicit unpaved tags can produce
an overlay. Untagged or uncertain coverage stays unknown. OSM data can be
incomplete; an unmarked trail is not proof of pavement or suitability for a
particular bike. Manual legs and loosely matched imports can have more gaps.
For display, unknown gaps up to 200 m can join two trail stretches when each
stretch is at least as long as the gap and at least 30 m. Mapped road crossings
remain limited to 50 m. Longer gaps and real geometry breaks stay separate.
Unpaved sections use a full-width ochre stroke with fine light dots at every
zoom level. Saved surface evidence and statistics are unchanged.

## Appearance

Route appearance offers **Solid** and **Colours**. Colours takes 2–8 colours,
with one-tap presets (Terrain, Rainbow, Sunset, Ocean, Forest, Fire, Aurora,
Neon), drawn as a **Blend** from start to finish, equal **Bands** along
the route, or a **Ribbon** of stripes side by side across the line (first colour
on the left). Stroke weight offers Fine, Regular and Bold. Colours have no
automatic white outline; explicitly saved outlines remain supported.

Elevation colouring is retired from the editor. Existing routes retain their
saved appearance, including on shared pages. Choose Solid or Colours to replace
it; that change is undoable. The elevation profile is unchanged.

## Wind & weather

**Wind & weather** estimates moving time from an average flat speed (remembered per
ride type in this browser) plus a climbing allowance, then shows the finish
time and sunset for a chosen start, warning when the ride runs into darkness.
**Check wind & weather** splits the ride into eight sections, fetches the
hourly forecast for when you would reach each one (Open-Meteo, up to 15 days
ahead) and shows headwind, crosswind and tailwind along the route, with
temperature, gusts and rain chance. Wind is shown in one map compass, which
rotates with the map; **Show wind compass** controls its visibility. It shows
variable/calm conditions when there is no meaningful single direction. Set
`WEATHER_URL=` to turn forecasts off.

## Find stops

Choose **Cafés & bakeries**, **Restaurants & food**, or both, then search along
the route. Only selected categories are requested; water taps are not checked.
Results show distance along the route and distance off it. Click a result to
see it on the map, or **Add** to insert it as a routed waypoint. Both detour
legs must route successfully before the stop is added. A failed connection
leaves the route and found places intact. Successful additions show the added
distance and can be undone with the normal Undo control.

Results stay visible while editing and during a failed refresh. When the route
changes, a hint identifies distances from the previous search; **Search again**
updates them. Adding a stop does not automatically run another place search.
Places use OpenStreetMap unless the server has explicitly enabled Mapbox Search
Box storage under a separate agreement (see above).

## Laps for crits and loops

These controls are hidden by default. Enable `FEATURE_CRITS_ENABLED=true` to
show **Laps for crits & loops** in the Build tab. For a
crit, close the loop and set the number of laps. To ride in, repeat one part
and ride out,
choose the junction on the map where the loop starts and ends, then set its name
and total laps. Four laps includes the one already drawn. Adjust lap distances
in the controls/profile if the selected range needs correction.

The circuit must return within 20 m of its start and span at least 50 m. Up to
eight separate, non-overlapping circuit ranges are supported. Their lap counts
can differ by variant. Removing a repetition keeps the original drawn lap.
Whole-route laps are also available for a closed route; do not nest both modes.

Distance/climbing totals and GPX downloads include repeated laps. The map and
profile show the physical circuit once with a lap badge/rail. Approach and onward
legs happen once. An edit that breaks a circuit's anchors or closure needs
repair before export/save.

## Imports, sharing and recovery

Import GPX in the builder. Export GPX for the selected variant, including its
circuit repetitions and available heights. Publish a saved route from the
builder or the library to get a public page at `/r/{slug}`, where anyone can
switch between named variants (`?variant=`) and download GPX. To share, save the route and choose **Share link** in the builder (or **Share**
in your library): it makes the public page and copies the link, or opens the
share sheet on a phone. **Stop sharing** hides the page; sharing again restores
the same link. Public pages focus on the map and elevation profile, with a compact
route summary, sharing and GPX download. Multiple options can be compared in an
expandable table showing distance, climbing and estimated time.

New-route recovery is explicit. Existing-route drafts can recover when their
saved baseline matches; a stale draft requires a copy. If another device/tab
saved newer changes, a conflict preserves your work instead of overwriting the
newer route. Download a copy before refreshing to resolve it.

The experimental 3D flyover is off by default. Enable
`ROUTE_3D_PREVIEW_ENABLED=true` to try it. It previews
one physical lap, pauses on map interaction and restores the camera when closed.
It is an overview, not navigation; terrain tiles count toward provider usage.

Current bounds include 12 variants, 600 saved waypoints per variant, 50 marker
annotations and 10,000 geometry points per variant. A single routing request
accepts at most 50 waypoints. Route geometry retains a 1 MiB budget; validated
presentation images have their own bounded budget (up to 4 MiB for the complete
document). Expanded GPX exports are capped at 200,000 points; detailed circuits may therefore support fewer laps.

## Feature flags

Experimental crit/lap tools and route sections use independent deployment flags:

| Environment variable | Default | Enables |
| --- | --- | --- |
| `FEATURE_SURFACES_ENABLED` | `false` | Surface detection, unpaved overlays, surface legend and public surface summary. |
| `FEATURE_CRITS_ENABLED` | `false` | Crit/loop lap controls, circuit picking and editing, and circuit overlays on the map and elevation profile. |
| `FEATURE_ROUTE_SECTIONS_ENABLED` | `false` | Section creation, management, context actions, boundary dragging, section overlays and their legend entries. |

Set either variable to `true` in the server environment and restart the Go process.
There is no frontend rebuild requirement when changing flags. Reload open pages to
receive the new settings. Invalid boolean values fail startup rather than silently
changing a rollout.

`internal/features.Flags` is the server flag definition. Configuration parses it
once at startup, handlers pass the resolved values to both builder and public
route templates, and `web/mapper/feature-flags.ts` reads the same typed JSON
manifest on either page. Missing flags are disabled. URL parameters and browser
storage do not override them. These are deployment rollouts, not per-user
entitlements or security permissions; existing API authorization still applies.

Disabling a flag hides its tools and overlays without deleting saved sections,
circuit repetitions or variants. Existing routes can still be edited and saved;
anchor maintenance, validation, lap-aware totals and GPX exports retain their
existing behavior. Re-enabling a flag makes the saved features available again.
