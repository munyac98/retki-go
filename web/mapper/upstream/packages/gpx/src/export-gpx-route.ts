import {
  lineCoordinateAt,
  lineDistanceMeters,
  coordinateDistanceMeters,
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

export function exportGpxRoute(document: RouteDocument, options: {laps?:number} = {}): string {
  const laps=options.laps??1, single=routePoints(document);
  if(!Number.isInteger(laps)||laps<1||laps>50||single.length*laps>200000||(laps>1&&!document.closed))throw new Error('Use a closed circuit with up to 50 laps and 200,000 exported points.');
  const points=Array.from({length:laps},()=>single).flat();
  if (points.length < 2) throw new Error("A route requires at least two points to export.");
  const lapDistance=lineDistanceMeters({type:'LineString',coordinates:single.map(p=>p.coordinate)});
  const join=single.length>1?coordinateDistanceMeters(single.at(-1)!.coordinate,single[0].coordinate):0;
  const totalDistance=lapDistance*laps+join*(laps-1);
  const repeatOffset=(offset:number,lap:number)=>laps===1?offset:totalDistance>0?(lap*(lapDistance+join)+offset*lapDistance)/totalDistance:0;
  const singlePortable = portableRouteData(document);
  const portable = {...singlePortable,
    sections:Array.from({length:laps},(_,lap)=>singlePortable.sections.map(s=>({...s,id:laps===1?s.id:`${s.id}-lap-${lap+1}`,startOffset:repeatOffset(s.startOffset,lap),endOffset:repeatOffset(s.endOffset,lap)}))).flat(),
    markers:Array.from({length:laps},(_,lap)=>singlePortable.markers.map(m=>({...m,id:laps===1?m.id:`${m.id}-lap-${lap+1}`,offset:repeatOffset(m.offset,lap)}))).flat(),
  };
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
