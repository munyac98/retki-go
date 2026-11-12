import {circuitVisuals,circuitDistance} from './circuit-visuals';
import {useEffect,useState} from 'react';
import {routeAnchorOffset,routeDistanceMeters,type RouteDocument,type RouteEditor} from '@the-mapper/engine';
import {activeCircuitLaps,circuitTotals,circuitSections,setCircuitSections,circuitIssue,MAX_CIRCUIT_LAPS,MAX_CIRCUIT_EXPORT_POINTS,type CircuitSection} from './circuit';
import {DeleteButton} from './upstream/editor/DeleteButton';
export function CircuitLaps({route,editor,onSelect}:{route:RouteDocument;editor:RouteEditor;onSelect(id?:string):void}){
 const laps=activeCircuitLaps(route),sections=circuitSections(route),[value,setValue]=useState(String(laps)),[error,setError]=useState(''),[enabled,setEnabled]=useState(false);
 useEffect(()=>{setValue(String(laps));setError('');},[laps,route.activeVariantId]);
 if(route.waypoints.length<2)return null;
 const points=route.segments.reduce((n,s)=>n+s.geometry.coordinates.length,0),max=Math.min(MAX_CIRCUIT_LAPS,Math.floor(MAX_CIRCUIT_EXPORT_POINTS/Math.max(1,points)));
 function commit(){if(!route.closed||sections.length)return;const n=Number(value);if(!Number.isInteger(n)||n<1||n>max){setError(`Use 1–${max} total laps.`);return;}setError('');if(n===laps)return;editor.execute({type:'route.extension.set',pluginId:'retki.circuit',value:{...(route.extensions?.['retki.circuit']||{}),[route.activeVariantId||'primary']:n}});}
 const total=circuitTotals(route),issue=circuitIssue(route);
 if(!enabled&&laps<=1&&!sections.length)return <div className="circuit-laps circuit-laps--intro">
  <p className="control-hint">For crits and loop races. Repeat a lap and distance, climbing, elevation and GPX count every lap.</p>
  <button type="button" onClick={()=>setEnabled(true)}>Set up laps</button>
 </div>;
 return <fieldset className="circuit-laps"><legend className="visually-hidden">Laps</legend>
  {sections.length>0&&<ol className="circuit-repeat-list">{sections.map((section,i)=><CircuitRow key={section.id} section={section} index={i} route={route} editor={editor} onEdit={()=>onSelect(section.id)}/>)}</ol>}
  <label>Laps of the whole loop<input aria-label="Total laps" type="number" min="1" max={max} value={value} disabled={!route.closed||!!sections.length} onChange={e=>setValue(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();commit();}if(e.key==='Escape'){setValue(String(laps));setError('');}}}/></label>
  <p className="control-hint">{sections.length?`Circuit repeats included · ${Number((total.distance/1000).toFixed(1))} km total.`:route.closed?`${laps} ${laps===1?'lap':'laps'} of the whole route · ${Number((total.distance/1000).toFixed(1))} km total.`:'Close the loop (Route tools › Close loop) to ride it more than once.'}</p>
  {(error||issue)&&<p role="alert">{error||issue}</p>}
  <div className="circuit-laps__part">
   <p className="control-hint">Ride in, repeat one loop, then ride out: draw one full lap, then pick where it starts and ends.</p>
   <button type="button" disabled={laps>1||sections.length>=8||!route.segments.length} onClick={()=>onSelect()}>Repeat part of the route</button>
  </div>
 </fieldset>;
}
function CircuitRow({section,index,route,editor,onEdit}:{section:CircuitSection;index:number;route:RouteDocument;editor:RouteEditor;onEdit():void}){
 const [value,setValue]=useState(String(section.laps)),[error,setError]=useState('');
 useEffect(()=>{setValue(String(section.laps));setError('');},[section.laps]);
 const visual=circuitVisuals(route).find(item=>item.id===section.id);
 const start=routeAnchorOffset(route,section.start),end=routeAnchorOffset(route,section.end),name=section.name||`Circuit ${index+1}`;
 function commit(){const count=Number(value);if(!Number.isInteger(count)||count<2||count>50){setError('Use 2–50 total laps.');return;}setError('');if(count!==section.laps)setCircuitSections(editor,route,circuitSections(route).map(s=>s.id===section.id?{...s,laps:count}:s));}
 return <li><div className="circuit-repeat-heading"><button type="button" onClick={onEdit}>{name}</button><DeleteButton label={`Remove ${name}`} onClick={()=>setCircuitSections(editor,route,circuitSections(route).filter(s=>s.id!==section.id))}/></div>
 <label>{name} total laps<input type="number" min="2" max="50" value={value} onChange={e=>setValue(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();commit();}if(e.key==='Escape')setValue(String(section.laps));}}/></label>
 <small>{start===undefined||end===undefined?'Select the circuit again after changing its route points.':visual?`${circuitDistance(visual.distanceMeters)} per lap × ${section.laps} laps = ${circuitDistance(visual.distanceMeters*section.laps)}. Select the name to adjust.`:`${Number((start*routeDistanceMeters(route)/1000).toFixed(2))}–${Number((end*routeDistanceMeters(route)/1000).toFixed(2))} km`}</small>{error&&<p role="alert">{error}</p>}</li>;
}
