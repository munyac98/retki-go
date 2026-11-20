import {DEFAULT_ROUTE_COLOR,lineDistanceMeters,routeAnchorOffset,routeDistanceMeters,sliceLine,type RouteDocument} from '@the-mapper/engine';
import {activeCircuitLaps,circuitSections} from './circuit';
export type CircuitVisual={id:string;name:string;laps:number;startOffset:number;endOffset:number;distanceMeters:number;color:string;coordinates:[number,number][]};
const cached=new WeakMap<RouteDocument,readonly CircuitVisual[]>();
/** Physical lap ranges shared by map, profile and circuit summaries. */
export function circuitVisuals(document:RouteDocument):readonly CircuitVisual[]{
 const previous=cached.get(document);if(previous)return previous;
 const total=routeDistanceMeters(document),laps=activeCircuitLaps(document),sections=circuitSections(document);
 const ranges=sections.length?sections.flatMap(section=>{
  const startOffset=routeAnchorOffset(document,section.start),endOffset=routeAnchorOffset(document,section.end);
  return startOffset!==undefined&&endOffset!==undefined?[{...section,startOffset,endOffset}]:[];
 }):laps>1?[{id:'whole-route',name:document.name||'Circuit',laps,startOffset:0,endOffset:1}]:[];
 const visuals:CircuitVisual[]=[];
 for(const range of ranges){
  if(total<=0||range.endOffset<=range.startOffset)continue;
  const startM=range.startOffset*total,endM=range.endOffset*total,coordinates:[number,number][]=[];
  let travelled=0;
  for(const segment of document.segments){
   const length=lineDistanceMeters(segment.geometry),end=travelled+length;
   if(length>0&&end>startM&&travelled<endM){
    const line=sliceLine(segment.geometry,Math.max(0,(startM-travelled)/length),Math.min(1,(endM-travelled)/length));
    for(const coordinate of line.coordinates)coordinates.push([coordinate.longitude,coordinate.latitude]);
   }
   travelled=end;
  }
  if(coordinates.length<2)continue;
  visuals.push({...range,distanceMeters:endM-startM,color:document.style.color||DEFAULT_ROUTE_COLOR,coordinates});
 }
 cached.set(document,visuals);return visuals;
}
export function circuitDistance(metres:number){return `${Number((metres/1000).toFixed(1))} km`;}
