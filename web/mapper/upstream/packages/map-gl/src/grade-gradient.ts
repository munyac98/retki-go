import type { RouteDocument } from "@the-mapper/engine";

/** Grade bands shared with the elevation profile, so map and profile agree. */
export const GRADE_BANDS = [
  { id: "downhill", label: "Downhill", color: "#2563eb", below: -3 },
  { id: "gentle", label: "Gentle", color: "#64748b", below: 3 },
  { id: "uphill", label: "Uphill 3–6%", color: "#c27803", below: 6 },
  { id: "steep", label: "Steep 6%+", color: "#be185d", below: Infinity },
] as const;

/** Grades are measured over this distance so elevation noise doesn't flicker. */
const SMOOTHING_METERS = 100;
/** Shorter colour runs merge into their neighbour. */
const MIN_RUN_METERS = 60;
const MAX_STOPS = 400;

const bandFor = (grade: number) => GRADE_BANDS.findIndex(band => grade < band.below);

function haversine(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const rad = Math.PI / 180, dLat = (b.latitude - a.latitude) * rad, dLon = (b.longitude - a.longitude) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6_371_008.8 * Math.asin(Math.sqrt(h));
}

/**
 * A `line-gradient` step expression colouring the route by steepness, or
 * undefined when the route has no usable elevations or isn't one continuous
 * line (line-progress restarts on every disconnected feature).
 */
export function gradeGradientExpression(document: RouteDocument): unknown[] | undefined {
  const points: { distance: number; elevation: number | undefined }[] = [];
  let total = 0, previous: { latitude: number; longitude: number } | undefined, withElevation = 0;
  for (const segment of document.segments) {
    const coordinates = segment.geometry.coordinates;
    for (let index = 0; index < coordinates.length; index++) {
      const coordinate = coordinates[index]!;
      if (previous) {
        const step = haversine(previous, coordinate);
        // A gap between segments means separate features on the map.
        if (index === 0 && step > 1) return undefined;
        if (index === 0) continue;
        total += step;
      }
      previous = coordinate;
      const elevation = segment.elevations?.[index];
      const usable = typeof elevation === "number" && Number.isFinite(elevation);
      if (usable) withElevation++;
      points.push({ distance: total, elevation: usable ? elevation : undefined });
    }
  }
  if (total < SMOOTHING_METERS || withElevation < points.length * 0.8) return undefined;

  // Band at each point from the grade across a centred smoothing window.
  const bands: number[] = [];
  let low = 0, high = 0;
  for (let index = 0; index < points.length; index++) {
    const here = points[index]!.distance;
    while (points[low]!.distance < here - SMOOTHING_METERS / 2) low++;
    while (high < points.length - 1 && points[high + 1]!.distance <= here + SMOOTHING_METERS / 2) high++;
    const from = points[low]!, to = points[high]!;
    const run = to.distance - from.distance;
    const grade = run > 0 && from.elevation !== undefined && to.elevation !== undefined
      ? (to.elevation - from.elevation) / run * 100 : 0;
    bands.push(bandFor(grade));
  }

  // Collapse into runs, then fold runs that are too short into the previous one.
  const runs: { band: number; start: number }[] = [];
  for (let index = 0; index < points.length; index++) {
    if (runs.at(-1)?.band !== bands[index]) runs.push({ band: bands[index]!, start: points[index]!.distance });
  }
  const kept: typeof runs = [];
  for (let index = 0; index < runs.length; index++) {
    const run = runs[index]!, end = runs[index + 1]?.start ?? total;
    if (kept.length && end - run.start < MIN_RUN_METERS) continue;
    if (kept.at(-1)?.band === run.band) continue;
    kept.push(run);
  }
  const expression: unknown[] = ["step", ["line-progress"], GRADE_BANDS[kept[0]?.band ?? 1]!.color];
  let lastProgress = 0;
  for (const run of kept.slice(1, MAX_STOPS)) {
    // Stops must strictly increase.
    const progress = Math.min(1, Math.max(lastProgress + 1e-6, run.start / total));
    expression.push(progress, GRADE_BANDS[run.band]!.color);
    lastProgress = progress;
  }
  return expression;
}
