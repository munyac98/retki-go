import {coordinateDistanceMeters,routeDistanceMeters,routeElevationMetrics,type RouteDocument} from '@the-mapper/engine';
export const MAX_CIRCUIT_LAPS=50;
export const MAX_CIRCUIT_EXPORT_POINTS=200000;
const validCount=(value:unknown):value is number=>typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=MAX_CIRCUIT_LAPS;
export function circuitLaps(doc:RouteDocument,variantId=doc.activeVariantId):number {
 const counts=doc.extensions?.['retki.circuit'] as Record<string,number>|undefined;
 let key=variantId;
 for(let i=0;key&&i<12;i++){
  const count=counts?.[key];if(validCount(count))return count;
  key=doc.variants?.find(v=>v.id===key)?.sourceVariantId;
 }
 return validCount(counts?.primary)?counts.primary:1;
}
export function activeCircuitLaps(doc:RouteDocument){return doc.closed?circuitLaps(doc):1;}
export function circuitTotals(doc:RouteDocument){
 const laps=activeCircuitLaps(doc),first=doc.segments[0],last=doc.segments.at(-1),a=first?.geometry.coordinates[0],b=last?.geometry.coordinates.at(-1),elevation=routeElevationMetrics(doc);
 const join=a&&b?coordinateDistanceMeters(a,b):0;
 const rise=elevation&&first?.elevations&&last?.elevations?Math.max(0,first.elevations[0]-last.elevations.at(-1)!):0;
 return {laps,distance:routeDistanceMeters(doc)*laps+join*(laps-1),gain:elevation?elevation.gainMeters*laps+rise*(laps-1):undefined};
}
