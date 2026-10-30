import {useEffect,useRef,useState} from 'react';
import {useRouteEditor} from '@the-mapper/react';
import type {RouteDocument} from '@the-mapper/engine';
import {editor,root,currentRideType} from './host';
import {AssistantPlacePicker} from './AssistantPlacePicker';
import type {ResolvedPlace} from './assistant-actions';
import {addPlannedRide,type PlannedRide} from './ride-plan';

type Preview={base:RouteDocument;routes:PlannedRide[];rideType:string};
export function RidePlanner({onPreview}:{onPreview(points:PlannedRide['points']|undefined,restore?:boolean):void}) {
 const document=useRouteEditor(editor);
 const [searchStart,setSearchStart]=useState(!document.waypoints.length);
 const [place,setPlace]=useState<ResolvedPlace>();
 const [distance,setDistance]=useState(50);
 const [rideType,setRideType]=useState(currentRideType()==='road'?'road':'gravel');
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [preview,setPreview]=useState<Preview|null>(null),[selected,setSelected]=useState(0);
 const pending=useRef<AbortController|null>(null),heading=useRef(Math.floor(Math.random()*360));
 const previous=useRef(document);
 const callback=useRef(onPreview);callback.current=onPreview;
 useEffect(()=>()=>{pending.current?.abort();callback.current(undefined)},[]);
 useEffect(()=>{
  if(document!==previous.current){
   previous.current=document;
   if(pending.current||preview){pending.current?.abort();pending.current=null;setBusy(false);setPreview(null);callback.current(undefined);setMessage('The route changed. Generate a fresh preview.');}
  }
 },[document,preview]);
 function clear(restore=true){pending.current?.abort();pending.current=null;setBusy(false);setPreview(null);callback.current(undefined,restore);}
 async function generate(){
  clear();setMessage('Finding loops near your target distance…');setBusy(true);
  const request=new AbortController();pending.current=request;
  const base=editor.document;
  const start=(searchStart||!base.waypoints.length)?place:base.waypoints[0]?.coordinate;
  if(!start){setBusy(false);setMessage('Choose a starting place first.');pending.current=null;return}
  try {
   const response=await fetch(root.dataset.planUrl!,{method:'POST',headers:{'Content-Type':'application/json'},signal:request.signal,body:JSON.stringify({start:{lng:start.longitude,lat:start.latitude},distanceKm:distance,rideType,heading:heading.current})});
   const body=await response.json();if(request.signal.aborted||pending.current!==request)return;
   if(!response.ok)throw new Error(body.error||'Couldn’t plan a ride.');
   if(editor.document!==base)throw new Error('The route changed. Generate a fresh preview.');
   if(!Array.isArray(body.routes)||!body.routes.length)throw new Error('No suitable loops were found.');
   setPreview({base,routes:body.routes,rideType});setSelected(0);callback.current(body.routes[0].points);
   setMessage('Preview only. Choose a loop, then add it as a new route option.');heading.current=(heading.current+137)%360;
  }catch(error){if(!request.signal.aborted)setMessage(error instanceof Error?error.message:'Couldn’t plan a ride.')}
  finally{if(pending.current===request){pending.current=null;setBusy(false)}}
 }
 function accept(){if(!preview)return;try{
  const draft=preview;clear(false);addPlannedRide(editor,draft.base,draft.routes[selected],draft.rideType);
  setMessage('Loop added. Undo removes it; Save route keeps it.');
 }catch(error){setMessage(error instanceof Error?error.message:'Couldn’t add this loop.')}}
 return <details className="control-group ride-planner" onToggle={event=>{if(!event.currentTarget.open)clear()}}><summary>Plan a ride · Experimental</summary><div className="control-body">
  <p className="field-help">Find a loop from a starting place and approximate distance.</p>
  {document.waypoints.length>0&&<label>Starting point<select aria-label="Planning start" value={searchStart?'place':'current'} onChange={e=>{clear();setSearchStart(e.target.value==='place')}}><option value="current">Current route’s start</option><option value="place">Find another place</option></select></label>}
  {(searchStart||!document.waypoints.length)&&<AssistantPlacePicker change={{type:'route.startAt',values:{query:''}}} document={document} selected={place} onSelect={value=>{clear();setPlace(value)}}/>}
  <label>Approximate distance <output>{distance} km</output><input type="range" aria-label="Target distance" min={5} max={150} step={5} value={distance} onChange={e=>{clear();setDistance(Number(e.target.value))}}/></label>
  <label>Riding preference<select aria-label="Planning riding preference" value={rideType} onChange={e=>{clear();setRideType(e.target.value)}}><option value="road">Road</option><option value="gravel">Mixed surfaces</option></select></label>
  <p className="field-help">Actual distance varies. Mixed surfaces is a routing preference, not guaranteed gravel.</p>
  {message&&<p role="status">{message}</p>}
  {preview&&<div className="ride-planner__choices" role="group" aria-label="Suggested loops">{preview.routes.map((route,index)=><button type="button" key={index} aria-pressed={selected===index} onClick={()=>{setSelected(index);callback.current(route.points)}}><span>Loop {index+1} · {(route.distanceMeters/1000).toFixed(1)} km</span><small>{route.elevationAvailable?`${route.elevationGainMeters} m climbing`:'Elevation unavailable'} · {route.deviationPercent>0?'+':''}{route.deviationPercent}% from target</small></button>)}<button type="button" onClick={accept}>Add this loop</button><button type="button" onClick={()=>{clear();setMessage('Preview discarded. Your route is unchanged.')}}>Discard preview</button></div>}
  <button type="button" disabled={busy||((searchStart||!document.waypoints.length)&&!place)} onClick={()=>void generate()}>{busy?'Finding loops…':preview?'Find other loops':'Find loops'}</button>
  {busy&&<button type="button" onClick={()=>{clear();setMessage('Cancelled. Your route is unchanged.')}}>Cancel</button>}
 </div></details>;
}
