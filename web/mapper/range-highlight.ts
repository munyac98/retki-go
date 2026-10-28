import type {GeoJSONSource, Map, FitBoundsOptions} from 'mapbox-gl';
import {LngLatBounds} from './mapbox-global';

export function fitRangeCoordinates(map:Map,coordinates:[number,number][],options:FitBoundsOptions){
 if(coordinates.length<2)return;
 const bounds=new LngLatBounds();for(const coordinate of coordinates)bounds.extend(coordinate);
 map.stop();map.fitBounds(bounds,{maxZoom:15,retainPadding:false,...options});
}

/** One style-aware selection layer for builder and public route inspection. */
export function createRangeHighlight(map:Map,id:string){
 let selection:{coordinates:[number,number][];color:string}|undefined;
 const apply=()=>{
  if(!selection||!map.getLayer('the-mapper-route'))return;
  const data:GeoJSON.FeatureCollection<GeoJSON.LineString>={type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:selection.coordinates}}]};
  const source=map.getSource<GeoJSONSource>(id);
  if(source)source.setData(data);
  else{
   map.addSource(id,{type:'geojson',data});
   map.addLayer({id,type:'line',source:id,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':selection.color,'line-width':14,'line-opacity':.45}});
  }
  map.setPaintProperty(id,'line-color',selection.color);
 };
 const clear=()=>{
  selection=undefined;
  if(map.getLayer(id))map.removeLayer(id);
  if(map.getSource(id))map.removeSource(id);
 };
 // Route layers are restored asynchronously after style.load (marker images
 // may still be loading). Retry on styledata until their base layer exists.
 const restore=()=>{if(selection&&!map.getSource(id))apply();};
 map.on('style.load',restore);map.on('styledata',restore);
 return {
  show(coordinates:[number,number][],color:string,fit?:FitBoundsOptions){
   if(coordinates.length<2)return;
   selection={coordinates,color};apply();
   if(fit)fitRangeCoordinates(map,coordinates,fit);
  },
  clear,
  destroy(){map.off('style.load',restore);map.off('styledata',restore);clear();},
 };
}
