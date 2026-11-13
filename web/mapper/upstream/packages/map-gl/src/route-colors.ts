import type { RouteLineStyle } from "@the-mapper/engine";
import { ROUTE_ARROW_LAYER_ID, ROUTE_SOURCE_ID } from "./layer-ids.js";

export const MAX_ROUTE_COLORS = 8;
const RIBBON_LAYER_PREFIX = "the-mapper-route-ribbon-";
/** Each ribbon stripe stays at least this wide so flags stay legible. */
const MIN_STRIPE_WIDTH = 2.5;

/**
 * The route's colour sequence, or undefined for a single colour. Older
 * documents stored one end colour (`gradientColor`) for a two-colour fade.
 */
export function routeColors(style: RouteLineStyle): readonly string[] | undefined {
  const colors = style.gradientColors?.slice(0, MAX_ROUTE_COLORS);
  if (colors && colors.length >= 2) return colors;
  if (style.gradientColor) return [style.color ?? "#285b4d", style.gradientColor];
  return undefined;
}

/** A line-progress expression: a smooth blend, or equal solid bands along the route. */
export function colorProgressExpression(colors: readonly string[], mode: "blend" | "bands"): unknown[] {
  if (mode === "bands") {
    const expression: unknown[] = ["step", ["line-progress"], colors[0]];
    colors.slice(1).forEach((color, index) => expression.push((index + 1) / colors.length, color));
    return expression;
  }
  const expression: unknown[] = ["interpolate", ["linear"], ["line-progress"]];
  colors.forEach((color, index) => expression.push(index / (colors.length - 1), color));
  return expression;
}

/** Total width of a ribbon, so every stripe stays visible. */
export function ribbonWidth(colors: readonly string[], lineWidth: number): number {
  return Math.max(lineWidth, colors.length * MIN_STRIPE_WIDTH);
}

/**
 * Draws (or removes) side-by-side stripes, one layer per colour offset across
 * the line, like a flag laid along the route. Pass no colours to remove them.
 */
export function syncRibbonLayers(map: any, colors: readonly string[] | undefined, totalWidth: number, opacity: number) {
  const count = colors?.length ?? 0;
  const stripe = count ? totalWidth / count : 0;
  for (let index = 0; index < MAX_ROUTE_COLORS; index++) {
    const id = `${RIBBON_LAYER_PREFIX}${index}`;
    const exists = !!map.getLayer(id);
    if (index >= count) {
      if (exists) map.removeLayer(id);
      continue;
    }
    // Stripe 0 sits on the left of the direction of travel.
    const offset = (index - (count - 1) / 2) * stripe;
    const paint = {
      "line-color": colors![index],
      // A hair of overlap hides anti-aliasing seams between stripes.
      "line-width": stripe + 0.6,
      "line-offset": offset,
      "line-opacity": opacity,
    };
    if (!exists) {
      map.addLayer({
        id, type: "line", source: ROUTE_SOURCE_ID,
        layout: { "line-cap": "butt", "line-join": "round" },
        paint,
      }, map.getLayer(ROUTE_ARROW_LAYER_ID) ? ROUTE_ARROW_LAYER_ID : undefined);
    } else {
      for (const [property, value] of Object.entries(paint)) map.setPaintProperty(id, property, value);
    }
  }
}
