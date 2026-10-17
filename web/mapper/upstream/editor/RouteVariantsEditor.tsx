import { DeleteButton } from "./DeleteButton";
import type { RendererImageRegistry } from "@the-mapper/renderer";
import {
  lineDistanceMeters,
  routeVariantSegments,
  type RouteDocument,
  type RouteEditor,
  type RouteVariant,
} from "@the-mapper/engine";

const VARIANT_COLORS = ["#2563eb", "#f97316", "#8b5cf6", "#059669", "#e11d48"];

export function RouteVariantsEditor({
  editor,
  route,
  compare,
  onCompareChange,
  onCustomize,
}: Readonly<{
  editor: RouteEditor;
  route: RouteDocument;
  compare: boolean;
  onCompareChange(compare: boolean): void;
  onCustomize?(): void;
  assets: RendererImageRegistry;
}>) {
  const variants = route.variants ?? [];
  const active = variants.find(({ id }) => id === route.activeVariantId);
  const activeMetrics = active ? variantMetrics(active, route) : undefined;
  function addVariant() {
    const label = String.fromCharCode(65 + variants.length);
    editor.execute({
      type: "variant.add",
      name: variants.length === 0 ? `${label} · Full route` : `${label} · Route option`,
      color: variants.length === 0 ? route.style.color : VARIANT_COLORS[variants.length % VARIANT_COLORS.length],
    });
  }

  return (
    <details className="control-group" open>
      <summary>Route variants <span>{variants.length || "—"}</span></summary>
      <div className="control-body">
        <p className="control-hint">
          Duplicate a route, then edit the copy normally. It can share roads, diverge, or end somewhere else.
        </p>
        {variants.length > 1 && (
          <label className="compare-toggle">
            <input
              type="checkbox"
              checked={compare}
              onChange={(event) => onCompareChange(event.target.checked)}
            />
            Compare variants on map
          </label>
        )}
        {variants.length > 0 && (
          <div className="variant-list" role="list" aria-label="Saved route variants">
            {variants.map((variant, index) => {
              const metrics = variantMetrics(variant, route);
              const sourceIndex = variants.findIndex(({ id }) => id === variant.sourceVariantId);
              const distanceDelta = activeMetrics
                ? metrics.distanceMeters - activeMetrics.distanceMeters
                : 0;
              const climbingDelta = metrics.climbingMeters !== undefined
                && activeMetrics?.climbingMeters !== undefined
                ? metrics.climbingMeters - activeMetrics.climbingMeters
                : undefined;
              return (
              <button
                key={variant.id}
                type="button"
                aria-pressed={variant.id === route.activeVariantId}
                onClick={() => editor.execute({ type: "variant.select", variantId: variant.id })}
              >
                <span
                  className="variant-swatch"
                  style={{ background: variant.color ?? VARIANT_COLORS[index % VARIANT_COLORS.length] }}
                />
                <strong>{String.fromCharCode(65 + index)}</strong>
                <span className="variant-name">{variant.name.replace(/^[A-Z]\s*·\s*/, "")}</span>
                <small>
                  {(metrics.distanceMeters / 1_000).toFixed(1)} km
                  {sourceIndex === -1 ? "" : ` · based on ${String.fromCharCode(65 + sourceIndex)}`}
                  {variant.id === route.activeVariantId ? "" : formatDelta(distanceDelta / 1_000, " km")}
                  {climbingDelta === undefined ? "" : formatDelta(climbingDelta, " m")}
                </small>
              </button>
              );
            })}
          </div>
        )}
        {active && (
          <fieldset>
            <legend>Active variant</legend>
            <p className="control-hint">
              The copy opens immediately. Add, move, or remove points exactly as you would on any route.
            </p>
            <button
              type="button"
              disabled={route.geometryLocked || route.segments.length === 0}
              onClick={addVariant}
            >
              Duplicate as route {String.fromCharCode(65 + variants.length)}
            </button>
            <label>
              Variant name
              <input
                key={`${active.id}:${active.name}`}
                defaultValue={active.name}
                onBlur={(event) => {
                  const name = event.target.value.trim();
                  if (name && name !== active.name) {
                    editor.execute({ type: "variant.update", variantId: active.id, name });
                  }
                }}
              />
            </label>
            {onCustomize && <button type="button" onClick={onCustomize}>Customize appearance</button>}
            <DeleteButton label="Remove variant"
              onClick={() => editor.execute({ type: "variant.remove", variantId: active.id })}
            />
          </fieldset>
        )}
        {variants.length === 0 && (
          <button type="button" disabled={route.waypoints.length === 0} onClick={addVariant}>
            Create base variant A
          </button>
        )}
      </div>
    </details>
  );
}

function variantMetrics(variant: RouteVariant, route: RouteDocument) {
  const segments = routeVariantSegments(variant, route.variantNetwork);
  const climbing = segments.length > 0 && segments.every(({ elevations, geometry }) => (
    elevations?.length === geometry.coordinates.length
  ))
    ? segments.reduce((total, segment) => total + (segment.elevations?.slice(1).reduce(
        (sum, elevation, index) => (
          sum + Math.max(0, elevation - (segment.elevations?.[index] ?? elevation))
        ),
        0,
      ) ?? 0), 0)
    : undefined;
  return {
    distanceMeters: segments.reduce((total, segment) => (
      total + (segment.distanceMeters ?? lineDistanceMeters(segment.geometry))
    ), 0),
    climbingMeters: climbing,
  };
}

function formatDelta(value: number, unit: string) {
  if (Math.abs(value) < 0.05) return "";
  return ` · ${value > 0 ? "+" : ""}${value.toFixed(value < 10 && value > -10 ? 1 : 0)}${unit}`;
}
