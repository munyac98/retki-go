import {useEffect,useState} from 'react';
import type {RouteDocument,RouteEditor} from '@the-mapper/engine';
import {activeCircuitLaps,circuitTotals,MAX_CIRCUIT_LAPS,MAX_CIRCUIT_EXPORT_POINTS} from './circuit';
export function CircuitLaps({route,editor}:{route:RouteDocument;editor:RouteEditor}){
 const laps=activeCircuitLaps(route),[value,setValue]=useState(String(laps)),[error,setError]=useState('');
 useEffect(()=>{setValue(String(laps));setError('');},[laps,route.activeVariantId]);
 if(route.waypoints.length<2)return null;
 const points=route.segments.reduce((n,s)=>n+s.geometry.coordinates.length,0),max=Math.min(MAX_CIRCUIT_LAPS,Math.floor(MAX_CIRCUIT_EXPORT_POINTS/Math.max(1,points)));
 function commit(){if(!route.closed)return;const n=Number(value);if(!Number.isInteger(n)||n<1||n>max){setError(`Use 1–${max} total laps.`);return;}setError('');if(n===laps)return;editor.execute({type:'route.extension.set',pluginId:'retki.circuit',value:{...(route.extensions?.['retki.circuit']||{}),[route.activeVariantId||'primary']:n}});}
 const total=circuitTotals(route);
 return <fieldset className="circuit-laps"><legend>Circuit laps</legend><label>Total laps<input aria-label="Total laps" type="number" min="1" max={max} value={value} disabled={!route.closed} onChange={e=>setValue(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();commit();}if(e.key==='Escape'){setValue(String(laps));setError('');}}}/></label><p className="control-hint">{route.closed?`${laps} ${laps===1?'lap':'laps'} · ${(total.distance/1000).toFixed(1)} km total. Edit one loop; GPX includes every lap.`:'Close the loop to repeat this circuit.'}</p>{error&&<p role="alert">{error}</p>}</fieldset>;
}
