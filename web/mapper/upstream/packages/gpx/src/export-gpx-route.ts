import {
  routeTraversal, routeTraversalPoints, type CircuitRepeat,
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

export function exportGpxRoute(document: RouteDocument, options: {laps?:number;repeats?:readonly CircuitRepeat[]} = {}): string {
  const traversal=routeTraversal(routeTraversalPoints(document),options.repeats,options.laps);
  const points=traversal.points();
  if (points.length < 2) throw new Error("A route requires at least two points to export.");
  const singlePortable = portableRouteData(document);
  const expanded=traversal.spans.length>1;
  const markerCoordinates=new Map<string,Coordinate>();
  const outputOffset=(offset:number,span:typeof traversal.spans[number])=>traversal.distanceMeters>0?(span.outputStartM+(offset-span.startOffset)*traversal.baseDistance)/traversal.distanceMeters:0;
  const portable = {...singlePortable,
    sections:traversal.spans.flatMap((span,i)=>singlePortable.sections.flatMap(s=>{const start=Math.max(s.startOffset,span.startOffset),end=Math.min(s.endOffset,span.endOffset);return end>start?[{...s,id:expanded?`${s.id}-pass-${i+1}`:s.id,startOffset:outputOffset(start,span),endOffset:outputOffset(end,span)}]:[];})),
    markers:singlePortable.markers.flatMap(m=>{const seen=new Set<string>(),coordinate=traversal.pointAtOffset(m.offset).coordinate;return traversal.spans.flatMap((span,i)=>{if(m.offset<span.startOffset||m.offset>span.endOffset)return [];const offset=outputOffset(m.offset,span),key=offset.toFixed(10);if(seen.has(key))return [];seen.add(key);const id=expanded?`pass-${i+1}:${m.id}`:m.id;markerCoordinates.set(id,coordinate);return [{...m,id,offset}];});}),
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
        const coordinate = markerCoordinates.get(marker.id);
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
