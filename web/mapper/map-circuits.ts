import {lineCoordinateAt,type RouteDocument} from '@the-mapper/engine';
import {circuitSections} from './circuit';

// One physical marker per repeated circuit, shared by editor and public preview.
export function bindMapCircuits(map:any){
 const id='retki-circuit-labels';let route:RouteDocument|undefined;
 const apply=()=>{
  if(!route||!map.getLayer('the-mapper-route'))return;
  const data={type:'FeatureCollection',features:circuitSections(route).flatMap(section=>{
   const segment=route!.segments.find(s=>s.id===section.start.segmentId),point=segment&&lineCoordinateAt(segment.geometry,section.start.offset);
   return point?[{type:'Feature',properties:{label:`${section.name||'Circuit'} ×${section.laps}`},geometry:{type:'Point',coordinates:[point.longitude,point.latitude]}}]:[];
  })};
  if(!map.getSource(id)){
   map.addSource(id,{type:'geojson',data});map.addLayer({id,type:'symbol',source:id,layout:{'text-field':['get','label'],'text-size':12,'text-font':['Open Sans Semibold','Arial Unicode MS Bold'],'text-anchor':'top','text-offset':[0,1.2],'text-padding':10},paint:{'text-color':'#164e42','text-halo-color':'#fff','text-halo-width':2}});
  }else map.getSource(id).setData(data);
 };
 map.on('style.load',apply);
 return {update(doc:RouteDocument){route=doc;apply();},destroy(){map.off('style.load',apply);if(map.getLayer(id))map.removeLayer(id);if(map.getSource(id))map.removeSource(id);}};
}
