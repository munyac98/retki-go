import {useEffect,useRef,useState} from 'react';
import type {RouteDocument} from '@the-mapper/engine';
import {root} from './host';
import type {AssistantChange,ResolvedPlace} from './assistant-actions';

export function AssistantPlacePicker({change,document,selected,onSelect}: {
 change:AssistantChange;document:RouteDocument;selected?:ResolvedPlace;onSelect(place:ResolvedPlace|undefined):void;
}) {
 const [query,setQuery]=useState(String(change.values.query));
 const [results,setResults]=useState<ResolvedPlace[]>([]);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const pending=useRef<AbortController|null>(null);
 useEffect(()=>()=>pending.current?.abort(),[]);
 async function search() {
  pending.current?.abort();const request=new AbortController();pending.current=request;
  setBusy(true);setError('');setResults([]);onSelect(undefined);
  const point=change.type==='route.startAt'?document.waypoints[0]?.coordinate:change.type==='route.finishAt'?document.waypoints.at(-1)?.coordinate:document.waypoints[Math.floor(document.waypoints.length/2)]?.coordinate;
  try {
   const response=await fetch(root.dataset.placeSearchUrl!,{method:'POST',headers:{'Content-Type':'application/json'},signal:request.signal,
    body:JSON.stringify({query,longitude:point?.longitude || 0,latitude:point?.latitude || 0})});
   const body=await response.json();if(request.signal.aborted || pending.current!==request)return;
   if(!response.ok)throw new Error(body.error || 'Place search failed.');
   const places=(Array.isArray(body.places)?body.places:[]).filter((p:ResolvedPlace)=>typeof p.id==='string'&&typeof p.label==='string'&&Number.isFinite(p.longitude)&&Number.isFinite(p.latitude)&&Math.abs(p.longitude)<=180&&Math.abs(p.latitude)<=90);
   setResults(places);if(!places.length)setError('No places found. Try the full name, city or street address.');
  } catch(cause) {if(!request.signal.aborted)setError(cause instanceof Error?cause.message:'Place search failed.');}
  finally {if(pending.current===request){pending.current=null;setBusy(false);}}
 }
 return <section className="assistant-place-picker" aria-label={change.type==='route.startAt'?'Choose the start':change.type==='route.finishAt'?'Choose the new finish':'Choose a place to route through'}>
  <label>{change.type==='route.startAt'?'Starting place':change.type==='route.finishAt'?'New finish':'Place to route through'}
   <input aria-label="Place name or address" maxLength={150} value={query} onChange={event=>{pending.current?.abort();pending.current=null;setBusy(false);setQuery(event.target.value);setResults([]);setError('');onSelect(undefined);}} />
  </label>
  <button type="button" disabled={busy||query.trim().length<2} onClick={()=>void search()}>{busy?'Searching…':'Find places'}</button>
  {error&&<p role="alert">{error}</p>}
  {results.length>0&&<div className="assistant-place-results" role="group" aria-label="Matching places">{results.map(place=><button type="button" key={place.id} aria-pressed={selected?.id===place.id} onClick={()=>onSelect(place)}>{place.label}{selected?.id===place.id?' ✓':''}</button>)}</div>}
  {selected&&<p role="status">Selected: {selected.label}. {change.type==='route.startAt'?'Loops will start and finish nearby.':'The cycling router will calculate the path.'}</p>}
  <p className="field-help">Choose the exact place or park entrance. <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></p>
 </section>;
}
