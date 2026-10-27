import type { Coordinate, RouteLineStyle } from "@the-mapper/engine";
import type { ExpressionSpecification } from "maplibre-gl";

export function toMapGlLineGradient(
  style: RouteLineStyle,
  phase = 0,
  range: LineProgressRange = { start: 0, end: 1 },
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
    ["%", ["+", ["*", ["+", range.start, ["*", ["line-progress"], range.end - range.start]], repeat], phase], 1],
    ...stops.flatMap(({ offset, color }) => [offset, color]),
  ] as ExpressionSpecification;
}

export type LineProgressRange = Readonly<{ start: number; end: number }>;

/** Match the projected lengths used by GL line-progress, excluding gaps. */
export function lineProgressRanges(lines: readonly (readonly Coordinate[])[]): LineProgressRange[] {
  if (lines.length === 1) return [{ start: 0, end: 1 }];
  const projectY = (latitude: number) => {
    const radians = Math.max(-85.051129, Math.min(85.051129, latitude)) * Math.PI / 180;
    return Math.log(Math.tan(Math.PI / 4 + radians / 2));
  };
  const lengths = lines.map(coordinates => {
    let length = 0;
    for (let index = 1; index < coordinates.length; index++) {
      const previous = coordinates[index - 1]!, current = coordinates[index]!;
      length += Math.hypot((current.longitude - previous.longitude) * Math.PI / 180,
        projectY(current.latitude) - projectY(previous.latitude));
    }
    return length;
  });
  const total = lengths.reduce((sum, length) => sum + length, 0) || 1;
  let offset = 0;
  return lengths.map(length => {
    const start = offset / total;
    offset += length;
    return { start, end: offset / total };
  });
}
