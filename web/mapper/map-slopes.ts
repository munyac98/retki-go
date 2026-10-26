import {elevationRangeCoordinates, type ElevationAnalysis, type ElevationSlope, type SlopeKind} from './elevation-range';


// One view-only overlay for the builder and public map. It never changes route
// geometry, annotations, the camera, or the user's saved appearance.
export function bindMapSlopes(map:any,kind:SlopeKind,onSelect?:(slope:ElevationSlope,index:number,coordinate:[number,number])=>void){
 const sourceID=`retki-map-${kind}`;
 const layers=[`${sourceID}-halo`,`${sourceID}-line`,`${sourceID}-ends`,`${sourceID}-labels`];
 const color=kind==='climbs'?'#ea580c':'#2563eb',labelColor=kind==='climbs'?'#9a3412':'#1e40af';
 const label=kind==='climbs'?'Climb':'Descent';
 let analysis:ElevationAnalysis|null=null,visible=false,lastAnalysis:ElevationAnalysis|null=null;
 let data:any={type:'FeatureCollection',features:[]};
 const apply=()=>{
  if(!map.getLayer('the-mapper-route'))return;
  if(!map.getSource(sourceID)){
   map.addSource(sourceID,{type:'geojson',data});
   map.addLayer({id:layers[0],type:'line',source:sourceID,filter:['==',['geometry-type'],'LineString'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fff','line-width':13,'line-opacity':.95}});
   map.addLayer({id:layers[1],type:'line',source:sourceID,filter:['==',['geometry-type'],'LineString'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':color,'line-width':7,'line-opacity':.95}});
   map.addLayer({id:layers[2],type:'circle',source:sourceID,filter:['==',['get','role'],'end'],paint:{'circle-radius':4,'circle-color':color,'circle-stroke-color':'#fff','circle-stroke-width':2}});
   map.addLayer({id:layers[3],type:'symbol',source:sourceID,filter:['==',['get','role'],'label'],layout:{'text-field':['get','label'],'text-size':12,'text-font':['Open Sans Semibold','Arial Unicode MS Bold'],'text-anchor':'bottom','text-offset':[0,-1],'text-padding':8},paint:{'text-color':labelColor,'text-halo-color':'#fff','text-halo-width':2}});
  }
  map.getSource(sourceID).setData(data);
  for(const layer of layers)map.setLayoutProperty(layer,'visibility',visible&&analysis?.[kind].length?'visible':'none');
 };
 const update=(next:ElevationAnalysis|null,show:boolean)=>{
  analysis=next;visible=show;
  if(next!==lastAnalysis){
   lastAnalysis=next;
   data={type:'FeatureCollection',features:next?.[kind].flatMap((climb,index)=>{
    const coordinates=elevationRangeCoordinates(next,climb.startM,climb.endM);
    const middle=next.at((climb.startM+climb.endM)/2).point;
    const properties={climb:index+1,grade:climb.grade,distanceMeters:climb.distanceM,gainMeters:climb.gainM,lossMeters:climb.lossM,kind,label:`${label} ${index+1} · ${Number(climb.grade.toFixed(1))}%`};
    return [
     {type:'Feature',properties,geometry:{type:'LineString',coordinates}},
     {type:'Feature',properties:{...properties,role:'label'},geometry:{type:'Point',coordinates:[middle.lng,middle.lat]}},
     ...[coordinates[0],coordinates.at(-1)].map(coordinate=>({type:'Feature',properties:{...properties,role:'end'},geometry:{type:'Point',coordinates:coordinate}})),
    ];
   })||[]};
  }
  apply();
 };
 const select=(event:any)=>{
  if(!onSelect || !visible || !analysis || !event.lngLat)return;
  const feature=map.queryRenderedFeatures(event.point,{layers:layers.filter(layer=>map.getLayer(layer))})[0];
  const index=Number(feature?.properties?.climb)-1;
  const slope=analysis[kind][index];
  if(slope && Number.isFinite(event.lngLat.lng) && Number.isFinite(event.lngLat.lat))
    onSelect(slope,index,[event.lngLat.lng,event.lngLat.lat]);
 };
 if(onSelect)map.on('click',select);
 map.on('style.load',apply);
 return {update,destroy(){if(onSelect)map.off('click',select);map.off('style.load',apply);for(const layer of [...layers].reverse())if(map.getLayer(layer))map.removeLayer(layer);if(map.getSource(sourceID))map.removeSource(sourceID);}};
}
