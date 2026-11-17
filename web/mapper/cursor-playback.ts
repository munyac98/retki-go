import {coordinateDistanceMeters} from '@the-mapper/engine';

export type PlaybackRepeat='once'|'loop';
type Point={lng:number;lat:number};
/** Distance-based, view-only playback: one minute per lap, regardless of point density. */
export function createCursorPlayback(points:readonly Point[],show:(point:Point|null)=>void,onPlaying:(playing:boolean)=>void){
 const distances=[0];
 let speed=1,repeat:PlaybackRepeat='loop';
 let total=0,position=0,lastTime:number|undefined,frame=0,playing=false,disposed=false;
 for(let i=1;i<points.length;i++){
  total+=coordinateDistanceMeters({longitude:points[i-1].lng,latitude:points[i-1].lat},{longitude:points[i].lng,latitude:points[i].lat});
  distances.push(total);
 }
 const available=points.length>1&&total>0;
 function draw(){
  const distance=position*total;
  let lo=1,hi=points.length-1;
  while(lo<hi){const mid=(lo+hi)>>>1;if(distances[mid]<distance)lo=mid+1;else hi=mid;}
  const left=lo-1,span=distances[lo]-distances[left],fraction=span?(distance-distances[left])/span:0;
  const longitudeDelta=((points[lo].lng-points[left].lng+540)%360)-180;
  show({lng:points[left].lng+longitudeDelta*fraction,lat:points[left].lat+(points[lo].lat-points[left].lat)*fraction});
 }
 function tick(now:number){
  if(!playing||disposed)return;
  if(lastTime!==undefined)position+=(now-lastTime)*speed/60000;
  lastTime=now;
  if(position>=1){
   if(repeat==='loop')position%=1;
   else {position=1;draw();pause();return;}
  }
  draw();frame=requestAnimationFrame(tick);
 }
 function pause(){
  if(!playing)return;
  playing=false;cancelAnimationFrame(frame);lastTime=undefined;onPlaying(false);
 }
 return {
  available,
  get finished(){return repeat==='once'&&position>=1;},
  setRepeat(value:PlaybackRepeat){repeat=value;},
  setSpeed(value:number){if(Number.isFinite(value)&&value>=.25&&value<=16)speed=value;},
  play(){if(!available||playing||disposed)return;if(position>=1)position=0;playing=true;lastTime=undefined;onPlaying(true);draw();frame=requestAnimationFrame(tick);},
  pause,
  restart(){if(disposed||!available)return;position=0;lastTime=undefined;draw();},
  destroy(){pause();disposed=true;show(null);},
 };
}
