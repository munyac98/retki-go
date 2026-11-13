import { ColorPicker } from "./ColorPicker";
import type { RouteDocument, RouteEditor, RouteLineStyle } from "@the-mapper/engine";
import { MAX_ROUTE_COLORS, TERRAIN_COLORS, routeColors, routeElevationRange } from "@the-mapper/map-gl";
import { COLOR_PRESETS, presetSwatch } from "../../route-color-presets";

type RouteStyleEditorProps = Readonly<{
  editor: RouteEditor;
  route: RouteDocument;
}>;

const DEFAULT_COLOR = "#285b4d";
const DEFAULT_COLORS = ["#285b4d", "#e4572e"];

type ColorMode = "solid" | "colors" | "elevation";
type GradientMode = NonNullable<RouteLineStyle["gradientMode"]>;
const MODES: readonly { id: ColorMode; label: string }[] = [
  { id: "solid", label: "Solid" },
  { id: "colors", label: "Colours" },
  { id: "elevation", label: "Elevation" },
];
const COLOR_DRAWING: readonly { id: GradientMode; label: string; hint: string }[] = [
  { id: "blend", label: "Blend", hint: "Colours flow into each other from start to finish." },
  { id: "bands", label: "Bands", hint: "Equal solid blocks of colour along the route." },
  { id: "ribbon", label: "Ribbon", hint: "Stripes side by side across the line. The first colour is on the left." },
];
const ELEVATION_DRAWING: readonly { id: GradientMode; label: string; hint: string }[] = [
  { id: "blend", label: "Blend", hint: "Colours fade smoothly from the lowest point to the highest." },
  { id: "bands", label: "Bands", hint: "Contour-style steps: each colour covers an equal slice of height." },
];

/** Route colour: one colour, a set of colours along the route, or colours by height. */
export function RouteStyleEditor({ editor, route }: RouteStyleEditorProps) {
  const byHeight = route.style.colorBy === "elevation" || route.style.colorBy === "grade";
  const stored = routeColors(route.style);
  const mode: ColorMode = byHeight ? "elevation" : stored ? "colors" : "solid";
  const colors = stored ?? (mode === "elevation" ? TERRAIN_COLORS : undefined);
  const drawing = mode === "elevation" ? ELEVATION_DRAWING : COLOR_DRAWING;
  const storedMode: GradientMode = route.style.gradientMode ?? "blend";
  // A ribbon can't show height, so elevation treats it as a blend.
  const gradientMode: GradientMode = drawing.some(option => option.id === storedMode) ? storedMode : "blend";
  const range = mode === "elevation" ? routeElevationRange(route) : undefined;

  const update = (style: Partial<RouteLineStyle>, historyGroup?: string) =>
    editor.execute({ type: "route.style.update", style: style as RouteLineStyle }, historyGroup ? { historyGroup } : undefined);
  // Writing the list always retires the older two-colour `gradientColor` field.
  const setColors = (next: readonly string[], historyGroup?: string) =>
    update({ gradientColors: next, gradientColor: undefined }, historyGroup);

  const setMode = (next: ColorMode) => update({
    colorBy: next === "elevation" ? "elevation" : undefined,
    gradientColors: next === "solid" ? undefined : stored ?? (next === "elevation" ? TERRAIN_COLORS : DEFAULT_COLORS),
    gradientMode: next === "elevation" && storedMode === "ribbon" ? "blend" : route.style.gradientMode,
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

        {mode !== "solid" && colors && (
          <>
            <div className="route-presets" role="group" aria-label="Colour presets">
              {COLOR_PRESETS.map(preset => (
                <button key={preset.id} type="button" className="route-preset" title={preset.label}
                  aria-pressed={colors.length === preset.colors.length && colors.every((c, i) => c.toLowerCase() === preset.colors[i])}
                  onClick={() => update({
                    gradientColors: preset.colors, gradientColor: undefined,
                    // Elevation keeps its own drawing choice; presets set it only along the route.
                    ...(mode === "colors" ? { gradientMode: preset.mode } : {}),
                  })}>
                  <span className="route-preset__swatch" style={{ background: presetSwatch(preset) }} aria-hidden="true" />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
            {mode === "elevation" && (
              <p className="route-elevation-scale">
                <span>{range ? `Lowest ${Math.round(range.min)} m` : "Lowest"}</span>
                <span className="route-elevation-scale__bar" style={{ background: `linear-gradient(90deg, ${colors.join(", ")})` }} aria-hidden="true" />
                <span>{range ? `Highest ${Math.round(range.max)} m` : "Highest"}</span>
              </p>
            )}
            <ol className="route-color-list" aria-label={mode === "elevation" ? "Colours from lowest to highest" : "Route colours"}>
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
            <div className="route-appearance__modes" role="radiogroup" aria-label="How colours are drawn"
              style={{ gridTemplateColumns: `repeat(${drawing.length}, 1fr)` }}>
              {drawing.map(option => (
                <button key={option.id} type="button" role="radio" aria-checked={gradientMode === option.id}
                  onClick={() => gradientMode !== option.id && update({ gradientMode: option.id })}>{option.label}</button>
              ))}
            </div>
            <p className="control-hint">
              {drawing.find(option => option.id === gradientMode)!.hint}
              {mode === "elevation" && !range && " Heights are still loading; the route stays solid until they arrive."}
            </p>
          </>
        )}
      </section>
    </details>
  );
}
