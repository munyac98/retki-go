import type { LineStringGeometry } from "../document/geometry.js";
import type { RouteDocument } from "../document/route-document.js";
import type { Coordinate } from "../geo/coordinate.js";

const EARTH_RADIUS_METERS = 6_371_008.8;

export function routeDistanceMeters(document: RouteDocument): number {
  return document.segments.reduce((total, segment) => (
    total + (segment.distanceMeters ?? lineDistanceMeters(segment.geometry))
  ), 0);
}

export type RouteElevationMetrics = Readonly<{
  gainMeters: number;
  lossMeters: number;
}>;

export function routeElevationMetrics(
  document: RouteDocument,
): RouteElevationMetrics | undefined {
  const elevations = routeElevations(document);
  if (!elevations) return undefined;

  return elevations.slice(1).reduce<RouteElevationMetrics>((metrics, elevation, index) => {
    const change = elevation - (elevations[index] ?? elevation);
    return change >= 0
      ? { ...metrics, gainMeters: metrics.gainMeters + change }
      : { ...metrics, lossMeters: metrics.lossMeters - change };
  }, { gainMeters: 0, lossMeters: 0 });
}

function routeElevations(document: RouteDocument): number[] | undefined {
  if (document.segments.length === 0) return undefined;
  const elevations: number[] = [];
  for (const [index, segment] of document.segments.entries()) {
    if (
      !segment.elevations
      || segment.elevations.length !== segment.geometry.coordinates.length
    ) return undefined;
    elevations.push(...segment.elevations.slice(index === 0 ? 0 : 1));
  }
  return elevations.length > 0 ? elevations : undefined;
}

export function lineDistanceMeters(geometry: LineStringGeometry): number {
  return geometry.coordinates.slice(1).reduce((total, coordinate, index) => {
    const previous = geometry.coordinates[index];
    return previous ? total + coordinateDistanceMeters(previous, coordinate) : total;
  }, 0);
}

export function coordinateDistanceMeters(start: Coordinate, end: Coordinate): number {
  const latitudeDelta = radians(end.latitude - start.latitude);
  const longitudeDelta = radians(end.longitude - start.longitude);
  const startLatitude = radians(start.latitude);
  const endLatitude = radians(end.latitude);
  const haversine = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(startLatitude) * Math.cos(endLatitude) * Math.sin(longitudeDelta / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(haversine));
}

function radians(degrees: number) {
  return degrees * Math.PI / 180;
}
