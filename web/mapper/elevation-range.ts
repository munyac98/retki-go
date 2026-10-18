// Elevation analysis shapes produced by route-visuals.js, shared by the builder and the public preview.
export type ElevationRange = {startM:number; endM:number; distanceM:number; ascentM:number; descentM:number; netM:number; grade:number};
export type ElevationAnalysis = {
  total:number;
  points: {lng:number; lat:number; elevation:number}[];
  samples: {distance:number; elevation:number}[];
  climbs: (ElevationRange & {gainM:number})[];
  sampleStepM:number;
  range(start:number,end:number):ElevationRange|null;
  at(distance:number):{point:{lng:number;lat:number};elevation:number};
};
// elevationRangeCoordinates returns the route coordinates between two distances, for highlighting on the map.
export function elevationRangeCoordinates(analysis:ElevationAnalysis,start:number,end:number):[number,number][]{
  const first=analysis.at(start).point,last=analysis.at(end).point;
  return [[first.lng,first.lat],...analysis.points.flatMap((point,index)=>analysis.samples[index].distance>start&&analysis.samples[index].distance<end?[[point.lng,point.lat] as [number,number]]:[]),[last.lng,last.lat]];
}

