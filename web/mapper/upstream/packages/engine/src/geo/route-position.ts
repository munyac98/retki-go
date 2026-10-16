import type { RouteDocument } from "../document/route-document.js";
import type { RouteAnchor } from "../document/style.js";
import { coordinateDistanceMeters, lineDistanceMeters } from "../metrics/route-metrics.js";
import type { Coordinate } from "./coordinate.js";
import { lineCoordinateAt, nearestLineOffset } from "./line-position.js";

export function nearestRouteAnchor(
  document: RouteDocument,
  coordinate: Coordinate,
): RouteAnchor | undefined {
  let nearest: { anchor: RouteAnchor; distanceMeters: number } | undefined;
  for (const segment of document.segments) {
    const offset = nearestLineOffset(segment.geometry, coordinate);
    const projected = lineCoordinateAt(segment.geometry, offset);
    if (!projected) continue;
    const distanceMeters = coordinateDistanceMeters(projected, coordinate);
    if (!nearest || distanceMeters < nearest.distanceMeters) {
      nearest = { anchor: { segmentId: segment.id, offset }, distanceMeters };
    }
  }
  return nearest?.anchor;
}

export function routeAnchorOffset(
  document: RouteDocument,
  anchor: RouteAnchor,
): number | undefined {
  const lengths = document.segments.map(({ geometry }) => lineDistanceMeters(geometry));
  const total = sum(lengths);
  const index = document.segments.findIndex(({ id }) => id === anchor.segmentId);
  if (index === -1 || total === 0) return undefined;
  const before = sum(lengths.slice(0, index));
  return (before + (lengths[index] ?? 0) * clamp(anchor.offset)) / total;
}

export function routeOffsetAnchor(
  document: RouteDocument,
  offset: number,
): RouteAnchor | undefined {
  const lengths = document.segments.map(({ geometry }) => lineDistanceMeters(geometry));
  const total = sum(lengths);
  if (total === 0) return undefined;

  const target = total * clamp(offset);
  let travelled = 0;
  for (const [index, segment] of document.segments.entries()) {
    const length = lengths[index] ?? 0;
    if (travelled + length >= target || index === document.segments.length - 1) {
      return {
        segmentId: segment.id,
        offset: length === 0 ? 0 : (target - travelled) / length,
      };
    }
    travelled += length;
  }
  return undefined;
}

function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

function sum(values: readonly number[]) {
  return values.reduce((total, value) => total + value, 0);
}
