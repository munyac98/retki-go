import type {GeoJSONSource,Map,PaddingOptions} from 'mapbox-gl';
import type {RouteDocument} from '@the-mapper/engine';
import {Marker} from './mapbox-global';
import {circuitVisuals,circuitDistance,type CircuitVisual} from './circuit-visuals';
import {fitRangeCoordinates} from './range-highlight';

// A physical loop gets one band and one lap badge, never duplicated polylines.
export function bindMapCircuits(map:Map,fitPadding?:()=>PaddingOptions){
 const id='retki-circuits',band=id+'-band',gate=id+'-gate';
 let route:RouteDocument|undefined,visuals:readonly CircuitVisual[]=[];
 const markers:InstanceType<typeof Marker>[]=[];
 const apply=()=>{
  if(!route||!map.getLayer('the-mapper-route'))return;
  const data:GeoJSON.FeatureCollection={type:'FeatureCollection',features:visuals.flatMap(circuit=>[
   {type:'Feature' as const,properties:{color:circuit.color},geometry:{type:'LineString' as const,coordinates:circuit.coordinates}},
   {type:'Feature' as const,properties:{color:circuit.color},geometry:{type:'Point' as const,coordinates:circuit.coordinates[0]}},
  ])};
  const source=map.getSource<GeoJSONSource>(id);
  if(source)source.setData(data);else map.addSource(id,{type:'geojson',data});
  if(!map.getLayer(band))map.addLayer({id:band,type:'line',source:id,filter:['==',['geometry-type'],'LineString'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','color'],'line-width':(route.style.width||6)+14,'line-opacity':.2}},map.getLayer('the-mapper-route-casing')?'the-mapper-route-casing':'the-mapper-route');
  else map.setPaintProperty(band,'line-width',(route.style.width||6)+14);
  if(!map.getLayer(gate))map.addLayer({id:gate,type:'circle',source:id,filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':6,'circle-color':'#fff','circle-stroke-color':['get','color'],'circle-stroke-width':3}});
 };
 const restore=()=>{if(route&&!map.getSource(id))apply();};
 map.on('style.load',restore);map.on('styledata',restore);
 const clearMarkers=()=>{for(const marker of markers)marker.remove();markers.length=0;};
 return {
  update(doc:RouteDocument){
   if(doc===route)return;
   route=doc;visuals=circuitVisuals(doc);apply();clearMarkers();
   visuals.forEach((circuit,index)=>{
    const button=document.createElement('button');button.type='button';button.className='route-circuit-badge';button.style.setProperty('--circuit-color',circuit.color);
    button.setAttribute('aria-label',`${circuit.name}, ${circuit.laps} laps, ${circuitDistance(circuit.distanceMeters)} per lap. Show circuit`);
    button.title=`${circuitDistance(circuit.distanceMeters)} per lap · ${circuitDistance(circuit.distanceMeters*circuit.laps)} over ${circuit.laps} laps`;
    const label=document.createElement('span');label.className='route-circuit-badge__name';label.textContent=circuit.name;
    const count=document.createElement('span');count.className='route-circuit-badge__count';count.textContent=`↻ ${circuit.laps} laps`;
    button.append(label,count);
    button.addEventListener('click',event=>{event.stopPropagation();fitRangeCoordinates(map,circuit.coordinates,{padding:fitPadding?.()||{top:48,right:32,bottom:48,left:32},duration:300});});
    button.addEventListener('dblclick',event=>event.stopPropagation());
    const stacked=visuals.slice(0,index).filter(other=>Math.abs(other.coordinates[0][0]-circuit.coordinates[0][0])<.0002&&Math.abs(other.coordinates[0][1]-circuit.coordinates[0][1])<.0002).length;
    markers.push(new Marker({element:button,anchor:'bottom-left',offset:[10,-10-stacked*36]}).setLngLat(circuit.coordinates[0]).addTo(map));
   });
  },
  destroy(){map.off('style.load',restore);map.off('styledata',restore);clearMarkers();for(const layer of [gate,band])if(map.getLayer(layer))map.removeLayer(layer);if(map.getSource(id))map.removeSource(id);},
 };
}
