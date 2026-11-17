import {lineDistanceMeters,lineCoordinateAt,routeAnchorOffset,type Coordinate,type RouteDocument,type WaypointData} from '@the-mapper/engine';
import type {StopPlace} from './stop-popup';
import {markerKinds} from './upstream/editor/marker-kinds';
export type PlannedStop={source?:'osm'|'mapbox';id:string;name:string;kind:string;kindLabel:string;coordinate:Coordinate;distanceM:number;address?:string;openingHours:readonly string[]};
export function placeWaypointData(place:StopPlace):WaypointData{
 return {placeKind:place.kind,...(place.source?{placeSource:place.source}:{}),...(place.address?{address:place.address}:{}),...(place.openingHours?.length?{openingHours:[...place.openingHours]}:{})};
}
/** Named waypoints include older café detours; explicit marker notes are included too. */
export function plannedStops(route:RouteDocument):PlannedStop[]{
 const distances=new Map<string,number>();let distance=0;
 for(const segment of route.segments){
  if(!distances.has(segment.startWaypointId))distances.set(segment.startWaypointId,distance);
  distance+=lineDistanceMeters(segment.geometry);
  if(!distances.has(segment.endWaypointId))distances.set(segment.endWaypointId,distance);
 }
 const result:PlannedStop[]=[];
 for(const waypoint of route.waypoints){
  const along=distances.get(waypoint.id);
  if(!waypoint.name?.trim()||along===undefined)continue;
  const place=waypoint.data??{};
  const kind=typeof place.placeKind==='string'?place.placeKind:'';
  const endpoint=waypoint.id===route.waypoints[0]?.id||waypoint.id===route.waypoints.at(-1)?.id;
  const name=waypoint.name.trim();
  if(!kind&&(/^Waypoint \d+$/.test(name)||(endpoint&&(name==='Start'||name==='Finish'))))continue;
  result.push({id:`waypoint:${waypoint.id}`,name:waypoint.name,kind,kindLabel:markerKinds.get(kind)?.label??'Stop',coordinate:waypoint.coordinate,distanceM:along,
   ...(place.placeSource==='osm'||place.placeSource==='mapbox'?{source:place.placeSource}:{}),
   ...(typeof place.address==='string'?{address:place.address}:{}),openingHours:Array.isArray(place.openingHours)?place.openingHours.filter((line):line is string=>typeof line==='string'):[]});
 }
 const total=distance;
 for(const marker of route.markers){
  const offset=routeAnchorOffset(route,marker.anchor),segment=route.segments.find(segment=>segment.id===marker.anchor.segmentId);
  if(offset===undefined||!segment)continue;
  const at=lineCoordinateAt(segment.geometry,marker.anchor.offset);if(!at)continue;
  const definition=marker.kind?markerKinds.get(marker.kind):undefined;
  result.push({id:`marker:${marker.id}`,name:marker.label?.trim()||definition?.label||'Stop',kind:marker.kind??'',kindLabel:definition?.label??'Stop',coordinate:at,distanceM:offset*total,openingHours:[]});
 }
 return result.sort((a,b)=>a.distanceM-b.distanceM);
}
