import { ColorPicker } from "./ColorPicker";
import type { RouteDocument, RouteEditor } from "@the-mapper/engine";

type RouteStyleEditorProps = Readonly<{
  editor: RouteEditor;
  route: RouteDocument;
}>;

const DEFAULT_COLOR = "#285b4d";
const DEFAULT_GRADIENT_END = "#e4572e";

type ColorMode = "solid" | "fade" | "grade";
const MODES: readonly { id: ColorMode; label: string }[] = [
  { id: "solid", label: "Solid" },
  { id: "fade", label: "Fade" },
  { id: "grade", label: "Steepness" },
];

/** Route colour: one colour, a start-to-finish fade, or coloured by steepness. */
export function RouteStyleEditor({ editor, route }: RouteStyleEditorProps) {
  const mode: ColorMode = route.style.colorBy === "grade" ? "grade" : route.style.gradientColor ? "fade" : "solid";
  const setMode = (next: ColorMode) => editor.execute({
    type: "route.style.update",
    style: {
      colorBy: next === "grade" ? "grade" : undefined,
      gradientColor: next === "fade" ? route.style.gradientColor ?? DEFAULT_GRADIENT_END : undefined,
    },
  });
  return (
    <details className="control-group">
      <summary>Route appearance</summary>
      <section className="control-body route-appearance" aria-label="Route appearance">
        <div className="route-appearance__modes" role="radiogroup" aria-label="Route colour">
          {MODES.map(option => (
            <button key={option.id} type="button" role="radio" aria-checked={mode === option.id}
              onClick={() => mode !== option.id && setMode(option.id)}>{option.label}</button>
          ))}
        </div>
        {mode !== "grade" && (
          <label>
            {mode === "fade" ? "Start color" : "Route color"}
            <ColorPicker aria-label={mode === "fade" ? "Start color" : "Route color"} value={route.style.color ?? DEFAULT_COLOR}
              onChange={(color, historyGroup) => editor.execute({
                type: "route.style.update", style: { color },
              }, { historyGroup })} />
          </label>
        )}
        {mode === "fade" && (
          <label>
            End color
            <ColorPicker aria-label="End color" value={route.style.gradientColor ?? DEFAULT_GRADIENT_END}
              onChange={(gradientColor, historyGroup) => editor.execute({
                type: "route.style.update", style: { gradientColor },
              }, { historyGroup })} />
          </label>
        )}
        {mode === "grade" && (
          <p className="control-hint">Blue is downhill, grey is gentle, amber is 3–6% and pink is 6% or steeper, matching the elevation profile. Needs elevation data; until then the route stays solid.</p>
        )}
      </section>
    </details>
  );
}
