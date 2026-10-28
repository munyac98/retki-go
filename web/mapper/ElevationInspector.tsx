import {bindPanelDrag} from './panel-drag';
import {useEffect, useRef, useState} from 'react';

import {elevationRangeCoordinates, type ElevationAnalysis, type SlopeKind} from './elevation-range';

export function ElevationInspector({analysis,kind,getMap,onInspect,onClose,showRanges,onToggleMapRanges}:{kind:SlopeKind;showRanges:boolean;onToggleMapRanges():void;analysis:ElevationAnalysis;getMap():any;onInspect(start:number,end:number):void;onClose():void}){
  const ranges=analysis[kind],title=kind==='climbs'?'Climbs':'Descents',name=kind==='climbs'?'Climb':'Descent';
  const panel=useRef<HTMLElement>(null);
  const [minimized,setMinimized]=useState(false);
  useEffect(()=>{if(!panel.current)return;return bindPanelDrag(panel.current,'.retki-range-heading',()=>getMap()?.getContainer().getBoundingClientRect()??new DOMRect(0,0,innerWidth,innerHeight-120));},[]);
  const [selected,setSelected]=useState<number|null>(null);
  useEffect(()=>{document.querySelector<HTMLButtonElement>(`[aria-label="Close ${kind}"]`)?.focus();return()=>{requestAnimationFrame(()=>{if(document.activeElement===document.body)document.querySelector<HTMLButtonElement>(`[aria-label="Inspect ${kind}"]`)?.focus();});};},[kind]);
  useEffect(()=>{
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!event.defaultPrevented){event.preventDefault();onClose();}};
    window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);
  },[onClose]);
  useEffect(()=>{
    const map=getMap(),climb=selected===null?undefined:ranges[selected];
    if(!map||!climb)return;
    const id=`retki-${kind}-selection`,coordinates=elevationRangeCoordinates(analysis,climb.startM,climb.endM);
    const apply=()=>{
      if(!map.getLayer('the-mapper-route'))return;
      const data={type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates}}]};
      if(map.getSource(id))map.getSource(id).setData(data);
      else{map.addSource(id,{type:'geojson',data});map.addLayer({id,type:'line',source:id,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':kind==='climbs'?'#ea580c':'#2563eb','line-width':14,'line-opacity':.45}});}
    };
    apply();map.on('style.load',apply);
    return()=>{map.off('style.load',apply);if(map.getLayer(id))map.removeLayer(id);if(map.getSource(id))map.removeSource(id);};
  },[analysis,selected,kind]);
  return <section ref={panel} data-minimized={minimized} className="retki-climb-inspector" aria-label={`Route ${kind}`}>
    <div className="retki-range-heading" tabIndex={0} aria-label={`Move ${kind} panel with arrow keys`}><span>{title} <small>{ranges.length}</small></span><button type="button" aria-label={minimized?`Expand ${kind}`:`Minimize ${kind}`} aria-expanded={!minimized} onClick={()=>setMinimized(!minimized)}>{minimized?'＋':'−'}</button><button type="button" aria-label={`Close ${kind}`} onClick={onClose}>×</button></div>
    <div className="retki-climb-body" hidden={minimized}>
    <label className="retki-climb-toggle"><input type="checkbox" checked={showRanges} onChange={onToggleMapRanges}/>{`Show ${kind} on map`}</label>

    {ranges.length===0?<p>{`No ${kind} meet these minimums.`}</p>:<ol>{ranges.slice(0,20).map((slope,index)=><li key={index}><button type="button" aria-pressed={selected===index} onClick={()=>{setSelected(index);onInspect(slope.startM,slope.endM);}}>
      <span>{name} {index+1}<small>{Number((slope.startM/1000).toFixed(1))}–{Number((slope.endM/1000).toFixed(1))} km</small></span>
      <span>{Number((slope.distanceM/1000).toFixed(2))} km · {Math.round(kind==='climbs'?slope.gainM:slope.lossM)} m {kind==='climbs'?'rise':'drop'}<small>{Number(slope.grade.toFixed(1))}% average · ~{Number(slope.maxGrade.toFixed(1))}% {kind==='climbs'?'max':'steepest'}</small></span>
    </button></li>)}</ol>}
    {ranges.length>20&&<p>{`Showing the first 20 ${kind}.`}</p>}
    </div>
  </section>;
}
