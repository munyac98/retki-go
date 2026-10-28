import type {Coordinate} from './coordinate.js';
import type {RouteDocument} from '../document/route-document.js';
import {coordinateDistanceMeters} from '../metrics/route-metrics.js';

export type TraversalPoint={coordinate:Coordinate;elevation?:number};
export type CircuitRepeat={startOffset:number;endOffset:number;laps:number};
export const MAX_CIRCUIT_REPEATS=8;
export const MAX_TRAVERSAL_POINTS=200000;

export function routeTraversalPoints(document:RouteDocument):TraversalPoint[]{
 return document.segments.flatMap((segment,i)=>segment.geometry.coordinates.slice(i?1:0).map((coordinate,j)=>({coordinate,
  ...(segment.elevations?.length===segment.geometry.coordinates.length?{elevation:segment.elevations[j+(i?1:0)]}:{})})));
}

// A physical path stays stored once. This bounded itinerary supplies metrics,
// GPX points and annotation offsets without duplicating editor geometry.
export function routeTraversal(points:readonly TraversalPoint[],repeats:readonly CircuitRepeat[]=[],laps=1){
 if(!Number.isInteger(laps)||laps<1||laps>50||repeats.length>MAX_CIRCUIT_REPEATS)throw new Error('Use up to 8 circuits and 1–50 total laps.');
 if(laps>1&&repeats.length)throw new Error('Use circuit sections or whole-route laps, not both.');
 const distances=[0],rises=[0];let fullElevation=points.length>1;
 for(let i=0;i<points.length;i++){
  if(!Number.isFinite(points[i].elevation))fullElevation=false;
  if(i){distances.push(distances[i-1]+coordinateDistanceMeters(points[i-1].coordinate,points[i].coordinate));rises.push(rises[i-1]+Math.max(0,(points[i].elevation??0)-(points[i-1].elevation??0)));}
 }
 const baseDistance=distances.at(-1)??0;
 const at=(distance:number)=>{
  let low=0,high=Math.max(0,points.length-1);
  while(low<high){const middle=(low+high)>>>1;if(distances[middle]<distance)low=middle+1;else high=middle;}
  if(!points[low])throw new Error('Draw a route before adding circuit laps.');
  if(Math.abs(distances[low]-distance)<1e-7)return {point:fullElevation?points[low]:{coordinate:points[low].coordinate},rise:rises[low]};
  const left=Math.max(0,low-1),span=distances[low]-distances[left],t=span>0?(distance-distances[left])/span:0;
  const a=points[left],b=points[low];let longitude=b.coordinate.longitude-a.coordinate.longitude;if(longitude>180)longitude-=360;if(longitude< -180)longitude+=360;
  return {point:{coordinate:{longitude:((a.coordinate.longitude+longitude*t+540)%360)-180,latitude:a.coordinate.latitude+(b.coordinate.latitude-a.coordinate.latitude)*t},
   ...(fullElevation?{elevation:a.elevation!+(b.elevation!-a.elevation!)*t}:{})},rise:rises[left]+Math.max(0,(b.elevation??0)-(a.elevation??0))*t};
 };
 const ranges:{startOffset:number;endOffset:number}[]=[];
 let previous=0;
 for(const repeat of [...repeats].sort((a,b)=>a.startOffset-b.startOffset)){
  if(!Number.isFinite(repeat.startOffset)||!Number.isFinite(repeat.endOffset)||repeat.startOffset<previous||repeat.startOffset<0||repeat.endOffset>1||repeat.endOffset<=repeat.startOffset||!Number.isInteger(repeat.laps)||repeat.laps<2||repeat.laps>50)throw new Error('Choose separate circuit ranges and 2–50 total laps.');
  const start=repeat.startOffset*baseDistance,end=repeat.endOffset*baseDistance;
  if(end-start<50)throw new Error('Select a complete circuit at least 50 m long.');
  if(coordinateDistanceMeters(at(start).point.coordinate,at(end).point.coordinate)>20)throw new Error('This selection doesn’t form a loop. Choose where the loop starts and finishes on the map, or draw its return leg first.');
  if(repeat.startOffset>previous)ranges.push({startOffset:previous,endOffset:repeat.startOffset});
  for(let lap=0;lap<repeat.laps;lap++)ranges.push({startOffset:repeat.startOffset,endOffset:repeat.endOffset});
  previous=repeat.endOffset;
 }
 if(!repeats.length){for(let lap=0;lap<laps;lap++)ranges.push({startOffset:0,endOffset:1});}
 else if(previous<1)ranges.push({startOffset:previous,endOffset:1});
 if(laps>1&&points.length>1&&coordinateDistanceMeters(points[0].coordinate,points.at(-1)!.coordinate)>20)throw new Error('Close the route before repeating the whole route.');
 let distanceMeters=0,gainMeters=0,pointCount=0,last:TraversalPoint|undefined;
 const spans=ranges.map(range=>{
  const startM=range.startOffset*baseDistance,endM=range.endOffset*baseDistance;
  const start=at(startM),end=at(endM);
  if(last){distanceMeters+=coordinateDistanceMeters(last.coordinate,start.point.coordinate);gainMeters+=Math.max(0,(start.point.elevation??0)-(last.elevation??0));}
  const outputStartM=distanceMeters;distanceMeters+=endM-startM;gainMeters+=end.rise-start.rise;last=end.point;
  // Binary searches keep each repeated span independent of full-route size.
  const upper=(target:number,inclusive:boolean)=>{let lo=0,hi=distances.length;while(lo<hi){const mid=(lo+hi)>>>1;if(distances[mid]<target||(inclusive&&distances[mid]===target))lo=mid+1;else hi=mid;}return lo;};
  const first=upper(startM,true),after=upper(endM,false);
  pointCount+=2+Math.max(0,after-first);
  return {...range,startM,endM,outputStartM,outputEndM:distanceMeters,first,after,start:start.point,end:end.point};
 });
 if(pointCount>MAX_TRAVERSAL_POINTS)throw new Error('Reduce the laps: GPX exports support up to 200,000 points.');
 return {baseDistance,distanceMeters,gainMeters:fullElevation?gainMeters:undefined,pointCount,spans,pointAtOffset:(offset:number)=>at(Math.max(0,Math.min(1,offset))*baseDistance).point,
  points:()=>spans.flatMap(span=>[span.start,...points.slice(span.first,span.after).map(p=>fullElevation?p:{coordinate:p.coordinate}),span.end])};
}
