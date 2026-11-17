import type {Map} from 'mapbox-gl';
import type {RouteDocument} from '@the-mapper/engine';
import {ROUTE_ARROW_LAYER_ID} from './upstream/packages/map-gl/src/layer-ids';
/** A view override: saved arrow preferences stay untouched during playback. */
export function bindPlaybackArrows(map:Pick<Map,'getLayer'|'getLayoutProperty'|'setLayoutProperty'|'on'|'off'>,getDocument:()=>Pick<RouteDocument,'style'>){
 let playing=false;
 function sync(){
  if(!map.getLayer(ROUTE_ARROW_LAYER_ID))return;
  const visible=!playing&&getDocument().style.direction?.enabled!==false;
  const visibility=visible?'visible':'none';
  if(map.getLayoutProperty(ROUTE_ARROW_LAYER_ID,'visibility')!==visibility){
   map.setLayoutProperty(ROUTE_ARROW_LAYER_ID,'visibility',visibility);
  }
 }
 map.on('styledata',sync);
 return {
  setPlaying(value:boolean){playing=value;sync();},
  destroy(){map.off('styledata',sync);playing=false;sync();},
 };
}
