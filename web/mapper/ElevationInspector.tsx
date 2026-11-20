import type {Map} from 'mapbox-gl';
import {createRangeHighlight} from './range-highlight';
import {bindPanelDrag} from './panel-drag';
import {useEffect, useRef, useState} from 'react';

import {elevationRangeCoordinates, type ElevationAnalysis, type SlopeKind} from './elevation-range';
import {GradientPreview} from './GradientPreview';

export function ElevationInspector({analysis,kind,getMap,onInspect,onClose,showRanges,onToggleMapRanges}:{kind:SlopeKind;showRanges:boolean;onToggleMapRanges():void;analysis:ElevationAnalysis;getMap():Map|null;onInspect(start:number,end:number):void;onClose():void}){
  const ranges=analysis[kind];
  let title='Descents',name='Descent',color='#2563eb';
  if(kind==='climbs'){title='Climbs';name='Climb';color='#ea580c';}
  if(kind==='steepDrops'){title='Steep drops';name='Steep drop';color='#b45309';}
  const label=title.toLowerCase();
  const panel=useRef<HTMLElement>(null);
  const [minimized,setMinimized]=useState(false);
  useEffect(()=>{if(!panel.current)return;return bindPanelDrag(panel.current,'.retki-range-heading',()=>getMap()?.getContainer().getBoundingClientRect()??new DOMRect(0,0,innerWidth,innerHeight-120));},[]);
  const [selected,setSelected]=useState<number|null>(null);
  useEffect(()=>{document.querySelector<HTMLButtonElement>(`[aria-label="Close ${label}"]`)?.focus();return()=>{requestAnimationFrame(()=>{if(document.activeElement===document.body)document.querySelector<HTMLButtonElement>(`[aria-label^="Inspect ${label} ("]`)?.focus();});};},[kind]);
  useEffect(()=>{
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!event.defaultPrevented){event.preventDefault();onClose();}};
    window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);
  },[onClose]);
  useEffect(()=>{
    const map=getMap(),climb=selected===null?undefined:ranges[selected];
    if(!map||!climb)return;
    const highlight=createRangeHighlight(map,`retki-${kind}-selection`);
    highlight.show(elevationRangeCoordinates(analysis,climb.startM,climb.endM),color);
    return()=>highlight.destroy();
  },[analysis,selected,kind]);
  return <section ref={panel} data-minimized={minimized} className="retki-climb-inspector" aria-label={`Route ${label}`}>
    <div className="retki-range-heading" tabIndex={0} aria-label={`Move ${label} panel with arrow keys`}><span>{title} <small>{ranges.length}</small></span><button type="button" aria-label={minimized?`Expand ${label}`:`Minimize ${label}`} aria-expanded={!minimized} onClick={()=>setMinimized(!minimized)}>{minimized?'＋':'−'}</button><button type="button" aria-label={`Close ${label}`} onClick={onClose}>×</button></div>
    <div className="retki-climb-body" hidden={minimized}>
    {kind!=='steepDrops'&&<label className="retki-climb-toggle"><input type="checkbox" checked={showRanges} onChange={onToggleMapRanges}/>{`Show ${kind} on map`}</label>}
    {kind==='steepDrops'&&<p>Above 12% average downhill for more than 500 m. Select a drop to see it on the map and elevation profile.</p>}

    {ranges.length===0?<p>{`No ${label} meet these minimums.`}</p>:<ol>{ranges.slice(0,20).map((slope,index)=><li key={index}><button type="button" className="retki-climb-option" aria-pressed={selected===index} onClick={()=>{setSelected(index);onInspect(slope.startM,slope.endM);}}>
      <span className="retki-climb-summary"><span>{name} {index+1}<small>{Number((slope.startM/1000).toFixed(1))}–{Number((slope.endM/1000).toFixed(1))} km</small></span>
      <span>{Number((slope.distanceM/1000).toFixed(2))} km · {Math.round(kind==='climbs'?slope.gainM:slope.lossM)} m {kind==='climbs'?'rise':'drop'}<small>{Number(slope.grade.toFixed(1))}% average · ~{Number(slope.maxGrade.toFixed(1))}% {kind==='climbs'?'max':'steepest'}</small></span></span>
      <GradientPreview analysis={analysis} start={slope.startM} end={slope.endM}/>
    </button></li>)}</ol>}
    {ranges.length>20&&<p>{`Showing the first 20 ${label}.`}</p>}
    </div>
  </section>;
}
