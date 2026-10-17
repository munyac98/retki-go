import {useEffect, useState} from 'react';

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
export function elevationRangeCoordinates(analysis:ElevationAnalysis,start:number,end:number){
  const first=analysis.at(start).point,last=analysis.at(end).point;
  return [[first.lng,first.lat],...analysis.points.flatMap((point,index)=>analysis.samples[index].distance>start&&analysis.samples[index].distance<end?[[point.lng,point.lat]]:[]),[last.lng,last.lat]];
}

export function ElevationInspector({analysis,getMap,onInspect,onClose}:{analysis:ElevationAnalysis;getMap():any;onInspect(start:number,end:number):void;onClose():void}){
  const [selected,setSelected]=useState<number|null>(null);
  useEffect(()=>{document.querySelector<HTMLButtonElement>('[aria-label="Close climbs"]')?.focus();return()=>{requestAnimationFrame(()=>{if(document.activeElement===document.body)document.querySelector<HTMLButtonElement>('[aria-label="Inspect climbs"]')?.focus();});};},[]);
  useEffect(()=>{
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();onClose();}};
    window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);
  },[onClose]);
  useEffect(()=>{
    const map=getMap(),climb=selected===null?undefined:analysis.climbs[selected];
    if(!map||!climb)return;
    const id='retki-climb-selection',coordinates=elevationRangeCoordinates(analysis,climb.startM,climb.endM);
    const apply=()=>{
      if(!map.getLayer('the-mapper-route'))return;
      const data={type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates}}]};
      if(map.getSource(id))map.getSource(id).setData(data);
      else{map.addSource(id,{type:'geojson',data});map.addLayer({id,type:'line',source:id,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#0f766e','line-width':14,'line-opacity':.45}});}
    };
    apply();map.on('style.load',apply);
    return()=>{map.off('style.load',apply);if(map.getLayer(id))map.removeLayer(id);if(map.getSource(id))map.removeSource(id);};
  },[analysis,selected]);
  return <section className="retki-climb-inspector" aria-label="Route climbs">
    <div className="retki-range-heading"><span>Climbs <small>{analysis.climbs.length}</small></span><button type="button" aria-label="Close climbs" onClick={onClose}>×</button></div>
    <p>Estimated from elevation: at least 500 m long, 20 m of rise and 3% average grade. Select one to inspect the map and profile.</p>
    {analysis.climbs.length===0?<p>No sustained climbs found at this resolution. Short ramps can still be steep.</p>:<ol>{analysis.climbs.slice(0,20).map((climb,index)=><li key={index}><button type="button" aria-pressed={selected===index} onClick={()=>{setSelected(index);onInspect(climb.startM,climb.endM);}}>
      <span>Climb {index+1}<small>{Number((climb.startM/1000).toFixed(1))}–{Number((climb.endM/1000).toFixed(1))} km</small></span>
      <span>{Number((climb.distanceM/1000).toFixed(2))} km · {Math.round(climb.gainM)} m rise<small>{climb.grade.toFixed(1)}% average</small></span>
    </button></li>)}</ol>}
    {analysis.climbs.length>20&&<p>Showing the first 20 climbs.</p>}
    <p className="retki-climb-note">Terrain and imported heights are estimates. Small rises and descents may be smoothed together.{analysis.sampleStepM>50&&` Long-route sampling: about ${Math.round(analysis.sampleStepM)} m.`}</p>
  </section>;
}
