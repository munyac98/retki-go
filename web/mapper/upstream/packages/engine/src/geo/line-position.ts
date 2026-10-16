import type { LineStringGeometry } from "../document/geometry.js";
import { coordinateDistanceMeters } from "../metrics/route-metrics.js";
import type { Coordinate } from "./coordinate.js";

export function nearestLineOffset(
  geometry: LineStringGeometry,
  target: Coordinate,
): number {
  const lengths = segmentLengths(geometry);
  const total = sum(lengths);
  if (total === 0) return 0;

  let travelled = 0;
  let nearest = { distanceSquared: Number.POSITIVE_INFINITY, offset: 0 };
  for (let index = 0; index < geometry.coordinates.length - 1; index += 1) {
    const start = geometry.coordinates[index];
    const end = geometry.coordinates[index + 1];
    const length = lengths[index] ?? 0;
    if (!start || !end) continue;
    const projection = project(target, start, end);
    if (projection.distanceSquared < nearest.distanceSquared) {
      nearest = {
        distanceSquared: projection.distanceSquared,
        offset: (travelled + length * projection.ratio) / total,
      };
    }
    travelled += length;
  }
  return nearest.offset;
}

export function sliceLine(
  geometry: LineStringGeometry,
  startOffset: number,
  endOffset: number,
): LineStringGeometry {
  const start = clamp(Math.min(startOffset, endOffset));
  const end = clamp(Math.max(startOffset, endOffset));
  const lengths = segmentLengths(geometry);
  const total = sum(lengths);
  if (total === 0) return { type: "LineString", coordinates: [] };

  const coordinates: Coordinate[] = [coordinateAtDistance(geometry, lengths, total, start)];
  let travelled = 0;
  for (let index = 1; index < geometry.coordinates.length - 1; index += 1) {
    travelled += lengths[index - 1] ?? 0;
    const offset = travelled / total;
    const coordinate = geometry.coordinates[index];
    if (coordinate && offset > start && offset < end) coordinates.push(coordinate);
  }
  coordinates.push(coordinateAtDistance(geometry, lengths, total, end));
  return { type: "LineString", coordinates };
}

export function lineCoordinateAt(
  geometry: LineStringGeometry,
  offset: number,
): Coordinate | undefined {
  const first = geometry.coordinates[0];
  if (!first) return undefined;
  const lengths = segmentLengths(geometry);
  const total = sum(lengths);
  return total === 0
    ? first
    : coordinateAtDistance(geometry, lengths, total, clamp(offset));
}

function coordinateAtDistance(
  geometry: LineStringGeometry,
  lengths: readonly number[],
  total: number,
  offset: number,
): Coordinate {
  const target = total * offset;
  let travelled = 0;
  for (let index = 0; index < lengths.length; index += 1) {
    const length = lengths[index] ?? 0;
    const start = geometry.coordinates[index];
    const end = geometry.coordinates[index + 1];
    if (start && end && travelled + length >= target) {
      return interpolate(start, end, length === 0 ? 0 : (target - travelled) / length);
    }
    travelled += length;
  }
  return geometry.coordinates.at(-1) ?? { longitude: 0, latitude: 0 };
}

function segmentLengths(geometry: LineStringGeometry) {
  return geometry.coordinates.slice(1).map((coordinate, index) => (
    coordinateDistanceMeters(geometry.coordinates[index] ?? coordinate, coordinate)
  ));
}

function project(target: Coordinate, start: Coordinate, end: Coordinate) {
  const latitudeScale = Math.cos(target.latitude * Math.PI / 180);
  const x = (target.longitude - start.longitude) * latitudeScale;
  const y = target.latitude - start.latitude;
  const dx = (end.longitude - start.longitude) * latitudeScale;
  const dy = end.latitude - start.latitude;
  const lengthSquared = dx * dx + dy * dy;
  const ratio = lengthSquared === 0 ? 0 : clamp((x * dx + y * dy) / lengthSquared);
  return {
    ratio,
    distanceSquared: (x - dx * ratio) ** 2 + (y - dy * ratio) ** 2,
  };
}

function interpolate(start: Coordinate, end: Coordinate, ratio: number): Coordinate {
  return {
    longitude: start.longitude + (end.longitude - start.longitude) * ratio,
    latitude: start.latitude + (end.latitude - start.latitude) * ratio,
  };
}

function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

function sum(values: readonly number[]) {
  return values.reduce((total, value) => total + value, 0);
}
