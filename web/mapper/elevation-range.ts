// Elevation analysis shapes produced by route-visuals.js, shared by the builder and the public preview.
export type ElevationRange = {startM:number; endM:number; distanceM:number; ascentM:number; descentM:number; netM:number; grade:number};
export type SlopeKind = 'climbs' | 'descents';
export type ElevationSlope = ElevationRange & {gainM:number;lossM:number;maxGrade:number;maxGradeWindowM:number};
export type ElevationAnalysis = {
  total:number;
  points: {lng:number; lat:number; elevation:number}[];
  samples: {distance:number; elevation:number}[];
  climbs: ElevationSlope[];
  descents: ElevationSlope[];
  sampleStepM:number;
  range(start:number,end:number):ElevationRange|null;
  at(distance:number):{point:{lng:number;lat:number};elevation:number};
};
// elevationRangeCoordinates returns the route coordinates between two distances, for highlighting on the map.
export function elevationRangeCoordinates(analysis:ElevationAnalysis,start:number,end:number):[number,number][]{
  const first=analysis.at(start).point,last=analysis.at(end).point;
  let low=0,high=analysis.samples.length;
  while(low<high){const middle=(low+high)>>>1;if(analysis.samples[middle].distance<=start)low=middle+1;else high=middle;}
  const coordinates:[number,number][]=[[first.lng,first.lat]];
  for(let i=low;i<analysis.points.length&&analysis.samples[i].distance<end;i++)coordinates.push([analysis.points[i].lng,analysis.points[i].lat]);
  coordinates.push([last.lng,last.lat]);return coordinates;
}
