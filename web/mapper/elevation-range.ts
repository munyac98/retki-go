import type {ElevationAnalysis} from './visuals/types';
export type {ElevationRange,SlopeKind,ElevationSlope,ElevationAnalysis} from './visuals/types';

// elevationRangeCoordinates returns the route coordinates between two distances, for highlighting on the map.
export function elevationRangeCoordinates(analysis:ElevationAnalysis,start:number,end:number):[number,number][]{
  const first=analysis.at(start).point,last=analysis.at(end).point;
  let low=0,high=analysis.samples.length;
  while(low<high){const middle=(low+high)>>>1;if(analysis.samples[middle].distance<=start)low=middle+1;else high=middle;}
  const coordinates:[number,number][]=[[first.lng,first.lat]];
  for(let i=low;i<analysis.points.length&&analysis.samples[i].distance<end;i++)coordinates.push([analysis.points[i].lng,analysis.points[i].lat]);
  coordinates.push([last.lng,last.lat]);return coordinates;
}
