import { ColorPicker } from "./ColorPicker";
import type { RouteDocument, RouteEditor, RouteLineStyle } from "@the-mapper/engine";
import { MAX_ROUTE_COLORS, routeColors } from "@the-mapper/map-gl";
import { COLOR_PRESETS, presetSwatch } from "../../route-color-presets";

type RouteStyleEditorProps = Readonly<{
  editor: RouteEditor;
  route: RouteDocument;
}>;

const DEFAULT_COLOR = "#285b4d";
const DEFAULT_COLORS = ["#285b4d", "#e4572e"];

type ColorMode = "solid" | "colors" | "grade";
type GradientMode = NonNullable<RouteLineStyle["gradientMode"]>;
const MODES: readonly { id: ColorMode; label: string }[] = [
  { id: "solid", label: "Solid" },
  { id: "colors", label: "Colours" },
  { id: "grade", label: "Steepness" },
];
const GRADIENT_MODES: readonly { id: GradientMode; label: string; hint: string }[] = [
  { id: "blend", label: "Blend", hint: "Colours flow into each other from start to finish." },
  { id: "bands", label: "Bands", hint: "Equal solid blocks of colour along the route." },
  { id: "ribbon", label: "Ribbon", hint: "Stripes side by side across the line, like a flag. The first colour is on the left." },
];

/** Route colour: one colour, a set of colours (blend, bands or ribbon), or steepness. */
export function RouteStyleEditor({ editor, route }: RouteStyleEditorProps) {
  const colors = routeColors(route.style);
  const mode: ColorMode = route.style.colorBy === "grade" ? "grade" : colors ? "colors" : "solid";
  const gradientMode: GradientMode = route.style.gradientMode ?? "blend";
  const update = (style: Partial<RouteLineStyle>, historyGroup?: string) =>
    editor.execute({ type: "route.style.update", style: style as RouteLineStyle }, historyGroup ? { historyGroup } : undefined);
  // Writing the list always retires the older two-colour `gradientColor` field.
  const setColors = (next: readonly string[], historyGroup?: string) =>
    update({ gradientColors: next, gradientColor: undefined }, historyGroup);

  const setMode = (next: ColorMode) => update({
    colorBy: next === "grade" ? "grade" : undefined,
    gradientColors: next === "colors" ? colors ?? DEFAULT_COLORS : undefined,
    gradientColor: undefined,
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

        {mode === "solid" && (
          <label>
            Route color
            <ColorPicker aria-label="Route color" value={route.style.color ?? DEFAULT_COLOR}
              onChange={(color, historyGroup) => update({ color }, historyGroup)} />
          </label>
        )}

        {mode === "colors" && colors && (
          <>
            <div className="route-presets" role="group" aria-label="Colour presets">
              {COLOR_PRESETS.map(preset => (
                <button key={preset.id} type="button" className="route-preset" title={preset.label}
                  aria-pressed={colors.length === preset.colors.length && colors.every((c, i) => c.toLowerCase() === preset.colors[i])}
                  onClick={() => update({ gradientColors: preset.colors, gradientMode: preset.mode, gradientColor: undefined })}>
                  <span className="route-preset__swatch" style={{ background: presetSwatch(preset) }} aria-hidden="true" />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
            <ol className="route-color-list" aria-label="Route colours">
              {colors.map((color, index) => (
                <li key={index}>
                  <ColorPicker aria-label={`Colour ${index + 1}`} value={color}
                    onChange={(next, historyGroup) => setColors(colors.map((c, i) => i === index ? next : c), historyGroup)} />
                  <button type="button" className="route-color-list__icon" aria-label={`Move colour ${index + 1} up`} title="Move up"
                    disabled={index === 0}
                    onClick={() => setColors(colors.map((c, i) => i === index - 1 ? colors[index]! : i === index ? colors[index - 1]! : c))}>↑</button>
                  <button type="button" className="route-color-list__icon" aria-label={`Remove colour ${index + 1}`} title="Remove"
                    disabled={colors.length <= 2}
                    onClick={() => setColors(colors.filter((_, i) => i !== index))}>×</button>
                </li>
              ))}
            </ol>
            <button type="button" disabled={colors.length >= MAX_ROUTE_COLORS}
              onClick={() => setColors([...colors, colors.at(-1) ?? DEFAULT_COLOR])}>
              {colors.length >= MAX_ROUTE_COLORS ? `Up to ${MAX_ROUTE_COLORS} colours` : "Add colour"}
            </button>
            <div className="route-appearance__modes" role="radiogroup" aria-label="How colours are drawn">
              {GRADIENT_MODES.map(option => (
                <button key={option.id} type="button" role="radio" aria-checked={gradientMode === option.id}
                  onClick={() => gradientMode !== option.id && update({ gradientMode: option.id })}>{option.label}</button>
              ))}
            </div>
            <p className="control-hint">{GRADIENT_MODES.find(option => option.id === gradientMode)!.hint}</p>
          </>
        )}

        {mode === "grade" && (
          <p className="control-hint">Blue is downhill, grey is gentle, amber is 3–6% and pink is 6% or steeper, matching the elevation profile. Needs elevation data; until then the route stays solid.</p>
        )}
      </section>
    </details>
  );
}
