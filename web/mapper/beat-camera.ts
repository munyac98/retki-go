import type {Map} from 'mapbox-gl';
import {beatZoom} from './route-music';

type Point={lng:number;lat:number};
export function createBeatCamera(map:Map,onInterrupt:()=>void){
 const media=window.matchMedia('(prefers-reduced-motion: reduce)');
 let original:{center:ReturnType<Map['getCenter']>;zoom:number;pitch:number;bearing:number}|undefined,lastPaint=-Infinity;
 function reset(restore=true){
  const camera=original;original=undefined;lastPaint=-Infinity;
  if(camera&&restore)map.jumpTo(camera);
 }
 const interrupt=(event:{originalEvent?:unknown})=>{if(event.originalEvent){reset(false);onInterrupt();}};
 const motion=()=>{if(media.matches)reset();};
 map.on('movestart',interrupt);media.addEventListener('change',motion);
 return {
  show(point:Point,time:number,bpm:number,intensity:number){
   if(media.matches||intensity===0){reset();return;}
   const now=performance.now();if(now-lastPaint<16)return;lastPaint=now;
   original??={center:map.getCenter(),zoom:map.getZoom(),pitch:map.getPitch(),bearing:map.getBearing()};
   const maximum=map.getMaxZoom(),minimum=map.getMinZoom();
   // Near the zoom limit, kick outwards so the beat cannot be flattened by clamping.
   const direction=original.zoom+beatZoom(0,bpm,intensity)>maximum?-1:1;
   const zoom=Math.max(minimum,Math.min(maximum,original.zoom+direction*beatZoom(time,bpm,intensity)));
   map.jumpTo({center:[point.lng,point.lat],zoom});
  },
  reset,
  destroy(){reset();map.off('movestart',interrupt);media.removeEventListener('change',motion);},
 };
}
