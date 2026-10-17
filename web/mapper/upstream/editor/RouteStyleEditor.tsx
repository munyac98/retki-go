import { ColorPicker } from "./ColorPicker";
import { DeleteButton } from "./DeleteButton";
import {
  evenlySpacedGradient,
  type RouteDocument,
  type RouteEditor,
  type RouteGradientStop,
} from "@the-mapper/engine";
import type { RendererImageRegistry } from "@the-mapper/renderer";

const GRADIENT_OPTIONS = [
  { id: "solid", label: "Solid", colors: [] },
  { id: "pride", label: "Rainbow Pride", colors: ["#e40303", "#ff8c00", "#ffed00", "#008026", "#24408e", "#732982"] },
  { id: "progress", label: "Progress Pride", colors: ["#000000", "#613915", "#73d7ee", "#f7a8b8", "#ffffff", "#e40303", "#ffed00", "#008026", "#24408e", "#732982"] },
  { id: "sunset", label: "Sunset", colors: ["#6d28d9", "#db2777", "#f97316", "#facc15"] },
  { id: "ocean", label: "Ocean", colors: ["#0f766e", "#0891b2", "#2563eb", "#312e81"] },
  { id: "forest", label: "Forest", colors: ["#14532d", "#16a34a", "#84cc16", "#facc15"] },
  { id: "aurora", label: "Aurora", colors: ["#7c3aed", "#2563eb", "#06b6d4", "#22c55e"] },
  { id: "fire", label: "Fire", colors: ["#7f1d1d", "#dc2626", "#f97316", "#facc15"] },
  { id: "glacier", label: "Glacier", colors: ["#172554", "#1d4ed8", "#38bdf8", "#ecfeff"] },
  { id: "voltage", label: "Voltage", colors: ["#bef264", "#22d3ee", "#6366f1", "#d946ef"] },
  { id: "terrain", label: "Terrain", colors: ["#14532d", "#65a30d", "#d6d3a3", "#9a3412"] },
  { id: "race", label: "Race stripe", colors: ["#dc2626", "#ffffff", "#2563eb", "#ffffff", "#dc2626"] },
  { id: "hazard", label: "High contrast", colors: ["#111827", "#facc15", "#111827", "#facc15"] },
  { id: "custom", label: "Custom", colors: [] },
] as const;

type GradientChoice = typeof GRADIENT_OPTIONS[number]["id"];

type RouteStyleEditorProps = Readonly<{
  advanced?: boolean;
  assets: RendererImageRegistry;
  editor: RouteEditor;
  route: RouteDocument;
}>;

export function RouteStyleEditor({ editor, route }: RouteStyleEditorProps) {
  const choice = gradientChoice(route.style.gradient);
  const customColors = route.style.gradient?.map(({ color }) => color) ?? [];

  function updateCustomColors(colors: readonly string[], historyGroup?: string) {
    editor.execute({
      type: "route.style.update",
      style: { gradient: evenlySpacedGradient(colors) },
    }, historyGroup ? { historyGroup } : undefined);
  }

  return (
    <details className="control-group" open>
      <summary>Route appearance</summary>
      <section className="control-body" aria-label="Route appearance">
      <p className="control-hint">Style the selected variant. Animation is shared by every variant.</p>
      <label>
        Color style
        <select
          aria-label="Color style"
          value={choice}
          onChange={(event) => {
            const selected = GRADIENT_OPTIONS.find(({ id }) => id === event.target.value);
            if (!selected) return;
            const colors = selected.id === "custom"
              ? customColors.length >= 2 ? customColors : [route.style.color ?? "#2563eb", "#f97316"]
              : selected.colors;
            updateCustomColors(colors);
          }}
        >
          {GRADIENT_OPTIONS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>

      {choice === "solid" && (
        <label>
          Route color
          <ColorPicker aria-label="Route color"
            value={route.style.color ?? "#2563eb"}
            onChange={(color, historyGroup) => editor.execute({
              type: "route.style.update",
              style: { color, gradient: [] },
            }, {
              historyGroup,
            })}
          />
        </label>
      )}

      {choice !== "solid" && (
        <fieldset>
          <legend>Gradient colors</legend>
          {customColors.map((color, index) => (
            <span key={index} className="gradient-stop-row">
              <ColorPicker
                aria-label={`Gradient color ${index + 1}`}
                value={color}
                onChange={(color, historyGroup) => updateCustomColors(
                  customColors.map((current, colorIndex) => (
                    colorIndex === index ? color : current
                  )),
                  historyGroup,
                )}
              />
              <DeleteButton label={`Remove gradient color ${index + 1}`}
                disabled={customColors.length <= 2}
                onClick={() => updateCustomColors(customColors.filter((_, colorIndex) => colorIndex !== index))}
              />
            </span>
          ))}
          <button
            type="button"
            disabled={customColors.length >= 4}
            onClick={() => updateCustomColors([...customColors, "#22c55e"])}
          >
            Add color
          </button>
        </fieldset>
      )}

      <label>
        Line width
        <input type="range" min="2" max="18" value={route.style.width ?? 4}
          onChange={(event) => editor.execute({type: "route.style.update", style: {width: event.target.valueAsNumber}})}
        />
      </label>

      {choice !== "solid" && (
        <fieldset>
          <legend>Gradient pattern</legend>
          <label>
            Pattern repeats
            <input
              type="number"
              min="1"
              max="64"
              disabled={route.style.gradientAnimation?.enabled === true}
              value={route.style.gradientAnimation?.enabled === true
                ? 1
                : route.style.gradientRepeat ?? 8}
              onChange={(event) => {
                if (!Number.isFinite(event.target.valueAsNumber)) return;
                editor.execute({
                  type: "route.style.update",
                  style: { gradientRepeat: event.target.valueAsNumber },
                });
              }}
            />
          </label>

        </fieldset>
      )}

      <fieldset>
        <legend>Animation · all variants</legend>
        <p className="control-hint">One setting for the whole route. Every gradient variant uses the same animation and speed; solid lines stay solid.</p>
          <label>
            <input
              type="checkbox"
              checked={route.style.gradientAnimation?.enabled === true}
              onChange={(event) => editor.execute({
                type: "route.style.update",
                style: {
                  gradientAnimation: {
                    ...route.style.gradientAnimation,
                    enabled: event.target.checked,
                  },
                },
              })}
            />
            Animate route gradients
          </label>
          {route.style.gradientAnimation?.enabled === true && (
            <label>
              Cycle duration (seconds)
              <input
                type="number"
                min="0.25"
                max="60"
                step="0.25"
                value={(route.style.gradientAnimation.durationMs ?? 3_000) / 1_000}
                onChange={(event) => {
                  if (!Number.isFinite(event.target.valueAsNumber)) return;
                  editor.execute({
                    type: "route.style.update",
                    style: {
                      gradientAnimation: {
                        enabled: true,
                        durationMs: event.target.valueAsNumber * 1_000,
                      },
                    },
                  });
                }}
              />
            </label>
          )}
      </fieldset>

      <fieldset>
        <legend>Names on map</legend>
        <label>
          <input
            type="checkbox"
            checked={route.labels?.routeName === true}
            onChange={(event) => editor.execute({
              type: "route.labels.update",
              labels: { routeName: event.target.checked },
            })}
          />
          Show route or option name
        </label>
        <label>
          <input
            type="checkbox"
            checked={route.labels?.sectionNames !== false}
            onChange={(event) => editor.execute({
              type: "route.labels.update",
              labels: { sectionNames: event.target.checked },
            })}
          />
          Show section names
        </label>
      </fieldset>

      </section>
    </details>
  );
}

function gradientChoice(stops: readonly RouteGradientStop[] | undefined): GradientChoice {
  if (!stops || stops.length < 2) return "solid";
  const colors = stops.map(({ color }) => color.toLowerCase());
  return GRADIENT_OPTIONS.find(({ id, colors: preset }) => (
    id !== "solid"
    && id !== "custom"
    && preset.length === colors.length
    && preset.every((color, index) => color === colors[index])
  ))?.id ?? "custom";
}
