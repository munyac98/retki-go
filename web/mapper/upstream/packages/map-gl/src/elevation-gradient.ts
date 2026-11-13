import type { RouteDocument } from "@the-mapper/engine";

/** Green valleys, tan hills, pale peaks: the palette when none is chosen. */
export const TERRAIN_COLORS = ["#2d6a4f", "#74c69d", "#e9c46a", "#bc6c25", "#f4f1ea"] as const;

/** Stops along the line for a smooth blend; enough for detail, bounded for long routes. */
const BLEND_STOPS = 240;
/** Contour bands shorter than this merge into their neighbour. */
const MIN_BAND_METERS = 60;
/** Below this height range the route is treated as flat and drawn in the lowest colour. */
const FLAT_METERS = 5;

export type ElevationRange = Readonly<{ min: number; max: number }>;

type ProfilePoint = { distance: number; elevation: number };
type Profile = { points: ProfilePoint[]; total: number; min: number; max: number };

const profiles = new WeakMap<object, Profile | null>();

function haversine(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const rad = Math.PI / 180, dLat = (b.latitude - a.latitude) * rad, dLon = (b.longitude - a.longitude) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6_371_008.8 * Math.asin(Math.sqrt(h));
}

/**
 * Distance and height along the route, or null when it has too few heights or
 * isn't one continuous line (line-progress restarts on every disconnected
 * feature, so colours couldn't line up). Cached per segment list.
 */
function routeProfile(document: RouteDocument): Profile | null {
  const cached = profiles.get(document.segments);
  if (cached !== undefined) return cached;
  const points: ProfilePoint[] = [];
  let total = 0, missing = 0, count = 0, previous: { latitude: number; longitude: number } | undefined;
  let result: Profile | null = null;
  build: {
    for (const segment of document.segments) {
      const coordinates = segment.geometry.coordinates;
      for (let index = 0; index < coordinates.length; index++) {
        const coordinate = coordinates[index]!;
        if (previous) {
          const step = haversine(previous, coordinate);
          if (index === 0 && step > 1) break build;
          if (index === 0) continue;
          total += step;
        }
        previous = coordinate;
        count++;
        const elevation = segment.elevations?.[index];
        if (typeof elevation === "number" && Number.isFinite(elevation)) points.push({ distance: total, elevation });
        else missing++;
      }
    }
    if (total <= 0 || points.length < 2 || missing > count * 0.2) break build;
    let min = Infinity, max = -Infinity;
    for (const { elevation } of points) { min = Math.min(min, elevation); max = Math.max(max, elevation); }
    result = { points, total, min, max };
  }
  profiles.set(document.segments, result);
  return result;
}

/** The route's lowest and highest points, when its heights are known. */
export function routeElevationRange(document: RouteDocument): ElevationRange | undefined {
  const profile = routeProfile(document);
  return profile ? { min: profile.min, max: profile.max } : undefined;
}

const hex = (color: string) => {
  const value = color.replace("#", "");
  const full = value.length === 3 ? value.split("").map(c => c + c).join("") : value;
  return [0, 2, 4].map(i => Number.parseInt(full.slice(i, i + 2), 16));
};

/** The palette colour at t (0 = lowest, 1 = highest), blended between neighbours. */
export function paletteAt(colors: readonly string[], t: number): string {
  if (colors.length === 1) return colors[0]!;
  const scaled = Math.min(1, Math.max(0, t)) * (colors.length - 1);
  const index = Math.min(colors.length - 2, Math.floor(scaled)), mix = scaled - index;
  const a = hex(colors[index]!), b = hex(colors[index + 1]!);
  return "#" + a.map((channel, i) => Math.round(channel + (b[i]! - channel) * mix).toString(16).padStart(2, "0")).join("");
}

/** Height at a distance along the profile, linearly interpolated. */
function elevationAt(points: readonly ProfilePoint[], distance: number, from: number): [number, number] {
  let index = from;
  while (index < points.length - 2 && points[index + 1]!.distance < distance) index++;
  const a = points[index]!, b = points[index + 1] ?? a;
  const span = b.distance - a.distance;
  const t = span > 0 ? Math.min(1, Math.max(0, (distance - a.distance) / span)) : 0;
  return [a.elevation + (b.elevation - a.elevation) * t, index];
}

/**
 * A `line-gradient` colouring the route by height: colours run from the
 * lowest point (first colour) to the highest (last). "bands" gives contour-like
 * steps of equal height; "blend" fades smoothly. Undefined without usable heights.
 */
export function elevationGradientExpression(document: RouteDocument, colors: readonly string[], mode: "blend" | "bands"): unknown[] | undefined {
  const profile = routeProfile(document);
  if (!profile || colors.length === 0) return undefined;
  const { points, total, min, max } = profile;
  if (max - min < FLAT_METERS) return ["step", ["line-progress"], colors[0]];
  const level = (elevation: number) => (elevation - min) / (max - min);

  if (mode === "bands") {
    const band = (elevation: number) => Math.min(colors.length - 1, Math.floor(level(elevation) * colors.length));
    const runs: { band: number; start: number }[] = [];
    for (const point of points) if (runs.at(-1)?.band !== band(point.elevation)) runs.push({ band: band(point.elevation), start: point.distance });
    const kept: typeof runs = [];
    runs.forEach((run, index) => {
      const end = runs[index + 1]?.start ?? total;
      if (kept.length && end - run.start < MIN_BAND_METERS) return;
      if (kept.at(-1)?.band !== run.band) kept.push(run);
    });
    const expression: unknown[] = ["step", ["line-progress"], colors[kept[0]?.band ?? 0]];
    let last = 0;
    for (const run of kept.slice(1, 400)) {
      const progress = Math.min(1, Math.max(last + 1e-6, run.start / total));
      expression.push(progress, colors[run.band]);
      last = progress;
    }
    return expression;
  }

  const expression: unknown[] = ["interpolate", ["linear"], ["line-progress"]];
  let cursor = 0;
  for (let stop = 0; stop <= BLEND_STOPS; stop++) {
    const progress = stop / BLEND_STOPS;
    const [elevation, next] = elevationAt(points, progress * total, cursor);
    cursor = next;
    expression.push(progress, paletteAt(colors, level(elevation)));
  }
  return expression;
}
