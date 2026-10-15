# Route builder

Open a ride's **Routes** tab to draw a new route or edit an existing one.
See [onboarding](onboarding.md) for local Mapbox and routing configuration.

## Editing

- Click empty map space to add the next stop.
- Click the route line to insert a stop into that leg. Drag the line to move a
  new via point; routing runs once when the drag ends.
- Click or tap an existing stop to open its menu beside the marker. Use **Make
  start**, **Make finish**, **Route here again**, or **Remove**. Drag the marker
  to move it. Selecting a marker does not remove it or create another stop.
- Expand **Stops** to reorder via points with the arrow buttons.
- **Reverse** changes travel direction; **Close loop** joins the finish to the start.
- Use Undo/Redo or Cmd/Ctrl-Z and Cmd/Ctrl-Shift-Z. Geometry history restores
  locally without requesting a new route. Text inputs retain normal text undo.
- Escape cancels a line drag or selection. Delete/Backspace removes a selected
  stop when focus is outside a text field.

## Presentation and ride plans

Choose Outdoors, Streets, Satellite, Light, or Dark. **3D terrain** changes the
landscape view; **Fit route** frames the route around the controls and elevation
profile. These are viewing preferences and do not change the saved route.

Route color, width, direction symbols, solid/dashed/dotted patterns, and
Sunset/Ocean/Forest gradients save with the route and appear in public previews.
Effort zones and Regroup/Water/Caution cues add rider instructions to the route.

Use **Duplicate route** to create an alternative from the current geometry.
The copy opens immediately with a different color; edit its stops to skip a
climb, shorten the ride, or change the finish. The original remains available
in **Route options**. Switch between options without leaving the map; each has
its own geometry and undo history. **Compare options on the map** shows the
other options as labeled, dashed lines. Up to twelve options can be compared
at once; saved geometry loads only when needed.

**Save route** saves the active option and keeps the builder open. Copies save
as new routes; they do not overwrite their source. Unsaved copies are also
kept in this browser for recovery after a refresh. Save options to keep them
across browsers and devices. Assign saved options together from the ride date
editor so riders can choose the version that suits their group.

## Surface estimates

**Check surfaces** matches the active route to Valhalla map data and colors the
matched sections as gravel, compacted ground, dirt/path, paved, rough pavement,
or unknown. The breakdown shows distance and percentage for each category.
The check leaves route geometry unchanged and runs separately from routing.
Save the route to include the report in its public preview. Recalculating a
route clears the old report; rerun the check after editing the path.

This is an estimate from map attributes, not a field survey. Valhalla can derive
attributes from road classifications where explicit surface tags are missing;
gravel, compacted ground, and other unpaved surfaces are kept distinct. The
matcher rejects substantial deviations from the drawn route rather than
labeling an unrelated nearby road.

Set `SURFACE_ANALYSIS_URL` to a Valhalla base URL that supports
[`trace_attributes`](https://github.com/valhalla/valhalla-docs/blob/master/map-matching/api-reference.md).
It is disabled by default. Clicking the check sends route coordinates to this
provider, including those of private rides; choose an appropriate provider
before enabling it. A private/self-hosted or contracted service is appropriate
for production. The public demo is suitable only for explicitly approved,
limited development checks.

Checks have a 12-second deadline, a six-per-minute per-user limit (burst two),
two concurrent provider slots, a bounded 24-hour success cache, and bounded
geometry/response sizes. Provider failures never prevent route editing or saving.
Reports include the provider, check time, and geometry fingerprint; saved
reports with a mismatched geometry fingerprint are discarded.

## Verification checklist

When changing the map, check selection versus deletion, line insertion on the
correct leg, a single routing request per drag, immediate undo, theme reloads,
saved appearance on public previews, and narrow screens with elevation visible.
Use stub routing responses for interaction checks to avoid external API costs;
also verify a real provider request when changing routing integration.

The editor supports up to 50 stops. Elevation depends on provider data or map
terrain coverage. A ride type is a routing preference, not a verified surface
classification; route builders should review the resulting roads and trails.
