import {LineSample} from "./LineSample";
import { ColorPicker } from "./ColorPicker";
import { DEFAULT_ROUTE_COLOR, type RouteDocument, type RouteEditor, type RouteLineStyle } from "@the-mapper/engine";
import { MAX_ROUTE_COLORS, TERRAIN_COLORS, routeColors } from "@the-mapper/map-gl";
import { COLOR_PRESETS } from "../../route-color-presets";

type RouteStyleEditorProps = Readonly<{
  editor: RouteEditor;
  route: RouteDocument;
}>;

const DEFAULT_COLORS = [DEFAULT_ROUTE_COLOR, "#e4572e"];

type ColorMode = "solid" | "colors";
type GradientMode = NonNullable<RouteLineStyle["gradientMode"]>;
const MODES: readonly { id: ColorMode; label: string }[] = [
  { id: "solid", label: "Solid" },
  { id: "colors", label: "Colours" },
];
const COLOR_DRAWING: readonly { id: GradientMode; label: string; hint: string }[] = [
  { id: "blend", label: "Blend", hint: "Colours flow into each other from start to finish." },
  { id: "bands", label: "Bands", hint: "Equal solid blocks of colour along the route." },
  { id: "ribbon", label: "Ribbon", hint: "Stripes side by side across the line. The first colour is on the left." },
];
/** Route colour: one colour or a set of colours along the route. */
export function RouteStyleEditor({ editor, route }: RouteStyleEditorProps) {
  const legacyElevation = route.style.colorBy === "elevation" || route.style.colorBy === "grade";
  const stored = routeColors(route.style);
  let mode: ColorMode | undefined;
  if (!legacyElevation) mode = stored ? "colors" : "solid";
  const colors = stored ?? (legacyElevation ? TERRAIN_COLORS : undefined);
  const gradientMode: GradientMode = route.style.gradientMode ?? "blend";
  const modeColors: Record<ColorMode, readonly string[]> = {
    solid: [route.style.color ?? DEFAULT_ROUTE_COLOR],
    colors: DEFAULT_COLORS,
  };

  const update = (style: Partial<RouteLineStyle>, historyGroup?: string) =>
    editor.execute({ type: "route.style.update", style: style as RouteLineStyle }, historyGroup ? { historyGroup } : undefined);
  // Writing the list always retires the older two-colour `gradientColor` field.
  const setColors = (next: readonly string[], historyGroup?: string) =>
    update({ gradientColors: next, gradientColor: undefined }, historyGroup);

  const setMode = (next: ColorMode) => update({
    colorBy: undefined,
    gradientColors: next === "solid" ? undefined : colors ?? DEFAULT_COLORS,
    gradientColor: undefined,
  });

  return (
    <div className="route-style-panel">
      <section className="control-body route-appearance" aria-label="Route appearance">
        <div className="route-line-preview"><LineSample colors={colors??[route.style.color??DEFAULT_ROUTE_COLOR]} mode={mode==="solid"?"blend":gradientMode} width={route.style.width??5}/></div>
        <div className="route-appearance__modes" role="radiogroup" aria-label="Route colour" style={{gridTemplateColumns: "repeat(2, minmax(0, 1fr))"}}>
          {MODES.map(option => (
            <button key={option.id} type="button" role="radio" aria-checked={mode === option.id}
              onClick={() => mode !== option.id && setMode(option.id)}><LineSample colors={modeColors[option.id]}/><span>{option.label}</span></button>
          ))}
        </div>

        {legacyElevation && <p className="control-hint">This route uses the retired elevation style. Choose Solid or Colours to change it.</p>}

        <fieldset className="route-pen-width"><legend>Stroke weight</legend><div role="group" aria-label="Line width">
          {[{label:'Fine',width:3},{label:'Regular',width:5},{label:'Bold',width:8}].map(pen=><button key={pen.width} type="button" aria-pressed={(route.style.width??5)===pen.width} onClick={()=>update({width:pen.width})}><span style={{height:pen.width,background:route.style.color??DEFAULT_ROUTE_COLOR}}/><small>{pen.label}</small></button>)}
        </div></fieldset>

        {mode === "solid" && (
          <label>
            Colour
            <ColorPicker aria-label="Route color" value={route.style.color ?? DEFAULT_ROUTE_COLOR}
              onChange={(color, historyGroup) => update({ color }, historyGroup)} />
          </label>
        )}

        {mode === "colors" && colors && (
          <>
            <div className="route-presets" role="group" aria-label="Colour presets">
              {COLOR_PRESETS.map(preset => (
                <button key={preset.id} type="button" className="route-preset" title={preset.label}
                  aria-pressed={colors.length === preset.colors.length && colors.every((c, i) => c.toLowerCase() === preset.colors[i])}
                  onClick={() => update({
                    gradientColors: preset.colors, gradientColor: undefined,
                    gradientMode: preset.mode,
                  })}>
                  <LineSample colors={preset.colors} mode={preset.mode}/>
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
            <details className="route-palette-editor"><summary>Edit colours <small>{colors.length}</small></summary>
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
              onClick={() => setColors([...colors, colors.at(-1) ?? DEFAULT_ROUTE_COLOR])}>
              {colors.length >= MAX_ROUTE_COLORS ? `Up to ${MAX_ROUTE_COLORS} colours` : "Add colour"}
            </button>
            </details>
            <div className="route-appearance__modes" role="radiogroup" aria-label="How colours are drawn"
              style={{ gridTemplateColumns: `repeat(${COLOR_DRAWING.length}, 1fr)` }}>
              {COLOR_DRAWING.map(option => (
                <button key={option.id} type="button" role="radio" aria-checked={gradientMode === option.id}
                  title={option.hint} onClick={() => gradientMode !== option.id && update({ gradientMode: option.id })}><LineSample colors={colors} mode={option.id}/><span>{option.label}</span></button>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
