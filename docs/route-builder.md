# Route builder

Open a ride's **Routes** tab to draw a new route or edit an existing one.
See [onboarding](onboarding.md) for local Mapbox and routing configuration.

## Editing

- Click empty map space to add the next stop.
- Click the route line to insert a stop into that leg. Drag the line to move a
  new via point; routing runs once when the drag ends.
- Click or tap an existing stop to select it. Use **Make start**, **Make finish**,
  or **Remove**. Drag the marker to move it. Selecting a marker does not remove it.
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

Create separate route options for different groups and assign them together to
one ride date. Save each option before opening another.

## Verification

When changing the map, check selection versus deletion, line insertion on the
correct leg, a single routing request per drag, immediate undo, theme reloads,
saved appearance on public previews, and narrow screens with elevation visible.
Use stub routing responses for interaction checks to avoid external API costs;
also verify a real provider request when changing routing integration.

The editor supports up to 50 stops. Elevation depends on provider data or map
terrain coverage. A ride type is a routing preference, not a verified surface
classification; route builders should review the resulting roads and trails.
