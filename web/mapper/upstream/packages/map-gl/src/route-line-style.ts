import type { RouteLineStyle } from "@the-mapper/engine";
import type { ExpressionSpecification } from "maplibre-gl";

export function toMapGlLineGradient(
  style: RouteLineStyle,
  phase = 0,
): ExpressionSpecification {
  const stops = style.gradient
    ?.filter(({ offset }) => offset >= 0 && offset <= 1)
    .toSorted((left, right) => left.offset - right.offset);
  if (!stops || stops.length < 2) return ["literal", style.color ?? "#2563eb"];
  const repeat = style.gradientAnimation?.enabled === true
    ? 1
    : Math.max(1, Math.min(64, Math.round(style.gradientRepeat ?? 8)));
  return [
    "interpolate",
    ["linear"],
    ["%", ["+", ["*", ["line-progress"], repeat], phase], 1],
    ...stops.flatMap(({ offset, color }) => [offset, color]),
  ] as ExpressionSpecification;
}
