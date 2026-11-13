# Route builder

Open the home page to draw a route; no account is needed. Sign in to save it to
your library at `/routes`, where you can reopen, publish or delete it. Local
drafts help recovery (an anonymous draft is restored after signing in) but are
not server-side history or cross-device saves.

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

Route tools contain reverse, open/close loop, point visibility, undo/redo and
clear. Cmd/Ctrl-Z undoes; Cmd/Ctrl-Shift-Z redoes. Map settings contain themes,
terrain and Fit route. Settings panels scroll independently from the map.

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

Appearance has a route color and outline color per variant. Gradients and line
animation are removed. Surface texture represents detected unpaved terrain.

## Elevation and sections

The bottom profile follows the active variant. Hover or touch it to inspect a
location on the map. Zoom into a range for more detail; reset to see the route.
Heights supplied by GPX are preserved; missing heights can be requested again.

Create sections through Add section in the profile. Use Sections to edit names,
types, colors and boundaries. Selecting a section highlights its range. Types
in use cannot be deleted. Sections are rider annotations, not terrain evidence.

Climbs and descents can be listed or highlighted on the map. They require at
least 1 km and 3% average grade. Maximum grade is an estimate over 100 m.
Select an item to frame it; closing inspection returns to the route. Grade mode
colors the profile by slope. Estimates depend on elevation quality.

## Stops and surfaces

Markers cover café, food, water, regroup, repair, first aid, hazards, toilets,
parking, lodging, viewpoints and photo stops. Select one to name it, fill its
details or choose which variants use it.

Surface detection runs automatically after editing pauses and reuses supplied
routing tags. Gravel, compacted, dirt and other explicit unpaved tags can produce
an overlay. Untagged or uncertain coverage stays unknown. OSM data can be
incomplete; an unmarked trail is not proof of pavement or suitability for a
particular bike. Manual legs and loosely matched imports can have more gaps.

## Appearance

Route appearance has three colour modes: **Solid**, **Colours** and
**Elevation**. Colours takes 2–8 colours, with one-tap presets (Terrain,
Rainbow, Sunset, Ocean, Forest, Fire, Aurora, Neon, Racing), drawn as a **Blend**
from start to finish, equal **Bands** along the route, or a **Ribbon** of
stripes side by side across the line (first colour on the left).
**Elevation** colours the line by height using the same palette, from the
route's lowest point (first colour) to its highest (last): a smooth **Blend**,
or contour-style **Bands** where each colour covers an equal slice of height.
The legend shows the real lowest and highest heights. It needs elevation data
and stays the solid colour until heights load. Routes saved with the older
Steepness mode are drawn as Elevation.

## Ride time, wind and weather

**Ride time** estimates moving time from an average flat speed (remembered per
ride type in this browser) plus a climbing allowance, then shows the finish
time and sunset for a chosen start, warning when the ride runs into darkness.
**Check wind & weather** splits the ride into eight sections, fetches the
hourly forecast for when you would reach each one (Open-Meteo, up to 15 days
ahead) and shows headwind, crosswind and tailwind along the route, with
temperature, gusts and rain chance. Set `WEATHER_URL=` to turn it off.

## Water and food

**Find stops along the route** lists cafés, bakeries, convenience stores and fuel
stations (Mapbox Search, within a short detour of the route) and drinking water
(OpenStreetMap via Overpass, within 150 m), with the distance along the route,
how far off it each one is, and the longest stretch without water. The two are
fetched separately: places usually appear within a second, and water fills in
when OpenStreetMap answers. Public Overpass instances are often busy, so water
has a 10-second budget and shows a note if it can't be checked; point
`OVERPASS_URL` at a dedicated instance for production. Without a Mapbox token,
everything comes from OpenStreetMap. Results are view-only map markers and are
not saved.

## Laps for crits and loops

This section is optional and collapsed until you choose **Set up laps**. For a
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
the same link. Public pages with
several options show a comparison table (distance, climbing, climbing per km
and estimated time), and **Print course** prints a clean course sheet with the
map and elevation profile.

New-route recovery is explicit. Existing-route drafts can recover when their
saved baseline matches; a stale draft requires a copy. If another device/tab
saved newer changes, a conflict preserves your work instead of overwriting the
newer route. Download a copy before refreshing to resolve it.

The experimental 3D flyover is off by default. Enable
`ROUTE_3D_PREVIEW_ENABLED=true` to try it. It previews
one physical lap, pauses on map interaction and restores the camera when closed.
It is an overview, not navigation; terrain tiles count toward provider usage.

Current bounds include 12 variants, 50 stops and 10,000 points per flattened
variant, a 1 MiB save request and 200,000 expanded GPX points. Detailed circuits
may therefore support fewer laps.
