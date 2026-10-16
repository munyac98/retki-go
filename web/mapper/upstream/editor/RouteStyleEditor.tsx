import {
  evenlySpacedGradient,
  type RouteDocument,
  type RouteEditor,
  type RouteGradientStop,
} from "@the-mapper/engine";
import { useRef } from "react";
import type { RendererImageRegistry } from "@the-mapper/renderer";
import { LinePatternPicker } from "./LinePatternPicker";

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

export function RouteStyleEditor({ advanced = false, editor, route, assets }: RouteStyleEditorProps) {
  const colorHistoryGroup = useRef<string | undefined>(undefined);
  const gradientHistoryGroup = useRef<string | undefined>(undefined);
  const choice = gradientChoice(route.style.gradient);
  const customColors = route.style.gradient?.map(({ color }) => color) ?? [];

  function updateCustomColors(colors: readonly string[], historyGroup?: string) {
    editor.execute({
      type: "route.style.update",
      style: { gradient: evenlySpacedGradient(colors) },
    }, historyGroup ? { historyGroup } : undefined);
  }

  return (
    <details className="control-group">
      <summary>Route appearance</summary>
      <section className="control-body" aria-label="Route appearance">
      <label>
        Route color
        <input
          type="color"
          value={route.style.color ?? "#2563eb"}
          onPointerDown={() => {
            colorHistoryGroup.current = crypto.randomUUID();
          }}
          onFocus={() => {
            colorHistoryGroup.current ??= crypto.randomUUID();
          }}
          onBlur={() => {
            colorHistoryGroup.current = undefined;
          }}
          onChange={(event) => editor.execute({
            type: "route.style.update",
            style: { color: event.target.value, gradient: [], gradientAnimation: { enabled: false } },
          }, {
            historyGroup: colorHistoryGroup.current ?? crypto.randomUUID(),
          })}
        />
      </label>

      <LinePatternPicker
        assets={assets}
        allowUpload={advanced}
        value={route.style.pattern?.id}
        onChange={(patternId) => editor.execute({
            type: "route.style.update",
            style: { pattern: { id: patternId } },
          })}
      />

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

      <label>
        Line appearance
        <select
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
          <label>
            <input
              type="checkbox"
              checked={route.style.gradientAnimation?.enabled === true}
              onChange={(event) => editor.execute({
                type: "route.style.update",
                style: {
                  ...(event.target.checked ? { gradientRepeat: 1 } : {}),
                  gradientAnimation: {
                    ...route.style.gradientAnimation,
                    enabled: event.target.checked,
                  },
                },
              })}
            />
            Animate gradient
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
      )}

      {choice !== "solid" && (
        <fieldset>
          <legend>Gradient colors</legend>
          {customColors.map((color, index) => (
            <span key={index}>
              <input
                type="color"
                aria-label={`Gradient color ${index + 1}`}
                value={color}
                onPointerDown={() => {
                  gradientHistoryGroup.current = crypto.randomUUID();
                }}
                onFocus={() => {
                  gradientHistoryGroup.current ??= crypto.randomUUID();
                }}
                onBlur={() => {
                  gradientHistoryGroup.current = undefined;
                }}
                onChange={(event) => updateCustomColors(
                  customColors.map((current, colorIndex) => (
                    colorIndex === index ? event.target.value : current
                  )),
                  gradientHistoryGroup.current ?? crypto.randomUUID(),
                )}
              />
              <button
                type="button"
                disabled={customColors.length <= 2}
                onClick={() => updateCustomColors(customColors.filter((_, colorIndex) => colorIndex !== index))}
              >
                Remove
              </button>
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
