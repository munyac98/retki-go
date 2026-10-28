import {coordinateDistanceMeters,lineCoordinateAt,nearestLineOffset,routeTraversalPoints,type Coordinate,type RouteDocument} from '@the-mapper/engine';

/** Find the first complete lap through the clicked junction, without changing geometry. */
export function circuitAtPoint(document:RouteDocument,clicked:Coordinate):readonly [number,number]|undefined{
 const points=routeTraversalPoints(document);
 let junction:Coordinate|undefined,nearest=Infinity;
 for(let i=1;i<points.length;i++){
  const edge={type:'LineString' as const,coordinates:[points[i-1].coordinate,points[i].coordinate]};
  const projected=lineCoordinateAt(edge,nearestLineOffset(edge,clicked));
  if(!projected)continue;
  const distance=coordinateDistanceMeters(clicked,projected);
  if(distance<nearest){nearest=distance;junction=projected;}
 }
 if(!junction||nearest>30)return;
 // Consecutive nearby edges are one visit to the junction. A lap must leave
 // that area and return on a later visit, not merely cross adjacent edges.
 const visits:{metres:number;distance:number;coordinate:Coordinate}[]=[];
 let travelled=0,visit:typeof visits[number]|undefined;
 for(let i=1;i<points.length;i++){
  const edge={type:'LineString' as const,coordinates:[points[i-1].coordinate,points[i].coordinate]};
  const length=coordinateDistanceMeters(edge.coordinates[0],edge.coordinates[1]);
  const offset=nearestLineOffset(edge,junction),projected=lineCoordinateAt(edge,offset)!;
  const distance=coordinateDistanceMeters(junction,projected);
  if(distance<=10){
   if(!visit||distance<visit.distance)visit={metres:travelled+length*offset,distance,coordinate:projected};
  }else if(visit){visits.push(visit);visit=undefined;}
  if(visit&&coordinateDistanceMeters(junction,edge.coordinates[1])>10){visits.push(visit);visit=undefined;}
  travelled+=length;
 }
 if(visit)visits.push(visit);
 for(let i=1;i<visits.length;i++){
  const start=visits[i-1],end=visits[i];
  if(end.metres-start.metres>=50&&coordinateDistanceMeters(start.coordinate,end.coordinate)<=20)
   return [start.metres/travelled,end.metres/travelled];
 }
}
