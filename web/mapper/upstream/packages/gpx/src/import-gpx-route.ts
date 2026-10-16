import {
  createRouteDocument,
  lineDistanceMeters,
  routeOffsetAnchor,
  type RouteDocument,
} from "@the-mapper/engine";
import { parseGpx } from "./parse-gpx.js";

export type ImportGpxRouteOptions = Readonly<{
  id: string;
  createId?: () => string;
  now?: Date;
}>;

export function importGpxRoute(
  xml: string,
  options: ImportGpxRouteOptions,
): RouteDocument {
  const track = parseGpx(xml);
  const createId = options.createId ?? (() => crypto.randomUUID());
  const document = createRouteDocument({
    id: options.id,
    ...(track.name ? { name: track.name } : {}),
    ...(options.now ? { now: options.now } : {}),
  });
  const start = track.points[0];
  const end = track.points.at(-1);
  if (!start || !end) return document;

  const startWaypoint = { id: createId(), coordinate: start.coordinate, name: "Start" };
  const endWaypoint = { id: createId(), coordinate: end.coordinate, name: "Finish" };
  const geometry = {
    type: "LineString" as const,
    coordinates: track.points.map(({ coordinate }) => coordinate),
  };
  const elevations = track.points.every(({ elevation }) => elevation !== undefined)
    ? track.points.map(({ elevation }) => elevation as number)
    : undefined;
  const segmentId = createId();

  const imported: RouteDocument = {
    ...document,
    closed: track.routeData?.closed ?? sameCoordinate(start.coordinate, end.coordinate),
    geometryLocked: true,
    waypoints: [startWaypoint, endWaypoint],
    segments: [{
      id: segmentId,
      startWaypointId: startWaypoint.id,
      endWaypointId: endWaypoint.id,
      geometry,
      source: { providerId: "gpx" },
      distanceMeters: lineDistanceMeters(geometry),
      ...(elevations ? { elevations } : {}),
    }],
    ...(track.routeData ? {
      style: track.routeData.style,
      annotationTypes: track.routeData.annotationTypes,
    } : {}),
  };

  if (!track.routeData) return imported;
  return {
    ...imported,
    sections: track.routeData.sections.flatMap((section) => {
      const startAnchor = routeOffsetAnchor(imported, section.startOffset);
      const endAnchor = routeOffsetAnchor(imported, section.endOffset);
      return startAnchor && endAnchor ? [{
        id: section.id,
        start: startAnchor,
        end: endAnchor,
        ...(section.annotationTypeId ? { annotationTypeId: section.annotationTypeId } : {}),
        ...(section.name ? { name: section.name } : {}),
        ...(section.style ? { style: section.style } : {}),
        ...(section.data ? { data: section.data } : {}),
      }] : [];
    }),
    markers: track.routeData.markers.flatMap((marker) => {
      const anchor = routeOffsetAnchor(imported, marker.offset);
      return anchor ? [{
        id: marker.id,
        anchor,
        ...(marker.kind ? { kind: marker.kind } : {}),
        ...(marker.annotationTypeId ? { annotationTypeId: marker.annotationTypeId } : {}),
        ...(marker.label ? { label: marker.label } : {}),
        ...(marker.data ? { data: marker.data } : {}),
      }] : [];
    }),
  };
}

function sameCoordinate(
  left: Readonly<{ longitude: number; latitude: number }>,
  right: Readonly<{ longitude: number; latitude: number }>,
) {
  return left.longitude === right.longitude && left.latitude === right.latitude;
}
