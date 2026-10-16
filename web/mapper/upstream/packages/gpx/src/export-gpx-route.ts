import {
  lineCoordinateAt,
  type Coordinate,
  type RouteDocument,
} from "@the-mapper/engine";
import { XMLBuilder } from "fast-xml-parser";
import { portableRouteData } from "./portable-route-data.js";

const builder = new XMLBuilder({
  attributeNamePrefix: "@_",
  format: true,
  ignoreAttributes: false,
  suppressEmptyNode: true,
});

export function exportGpxRoute(document: RouteDocument): string {
  const points = routePoints(document);
  if (points.length < 2) throw new Error("A route requires at least two points to export.");
  const portable = portableRouteData(document);
  const line = {
    type: "LineString" as const,
    coordinates: points.map(({ coordinate }) => coordinate),
  };

  return builder.build({
    "?xml": { "@_version": "1.0", "@_encoding": "UTF-8" },
    gpx: {
      "@_version": "1.1",
      "@_creator": "The Mapper",
      "@_xmlns": "http://www.topografix.com/GPX/1/1",
      "@_xmlns:tm": "https://the-mapper.dev/gpx/1",
      metadata: {
        name: document.name,
        extensions: { "tm:route": { "#text": JSON.stringify(portable) } },
      },
      wpt: portable.markers.flatMap((marker) => {
        const coordinate = lineCoordinateAt(line, marker.offset);
        if (!coordinate) return [];
        return [{
          "@_lat": coordinate.latitude,
          "@_lon": coordinate.longitude,
          ...(marker.label ? { name: marker.label } : {}),
        }];
      }),
      trk: {
        name: document.name,
        trkseg: {
          trkpt: points.map(({ coordinate, elevation }) => ({
            "@_lat": coordinate.latitude,
            "@_lon": coordinate.longitude,
            ...(elevation === undefined ? {} : { ele: elevation }),
          })),
        },
      },
    },
  });
}

function routePoints(
  document: RouteDocument,
): Array<{ coordinate: Coordinate; elevation?: number }> {
  if (document.segments.length === 0) {
    return document.waypoints.map(({ coordinate }) => ({ coordinate }));
  }

  const points: Array<{ coordinate: Coordinate; elevation?: number }> = [];
  let hasFullElevation = true;
  for (const segment of document.segments) {
    const aligned = segment.elevations?.length === segment.geometry.coordinates.length;
    if (!aligned) hasFullElevation = false;
    segment.geometry.coordinates.forEach((coordinate, index) => {
      const previous = points.at(-1)?.coordinate;
      if (
        previous?.longitude === coordinate.longitude
        && previous.latitude === coordinate.latitude
      ) return;
      points.push({
        coordinate,
        ...(aligned ? { elevation: segment.elevations?.[index] } : {}),
      });
    });
  }
  return hasFullElevation
    ? points
    : points.map(({ coordinate }) => ({ coordinate }));
}
