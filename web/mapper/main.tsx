import '../../internal/web/assets/route-visuals.js';
import {createRoot} from 'react-dom/client';
import {useEffect,useRef,useState} from 'react';
import {MapboxRenderer,MAPBOX_STYLES} from '@the-mapper/mapbox';
import {MapGlContributionRegistry} from '@the-mapper/map-gl';
import {routeElevationMetrics} from '@the-mapper/engine';
import {RouteReview} from './RouteReview';
import {ProfileSectionEditor,profileDistance} from './ProfileSectionEditor';
import {EditorPlayground} from './upstream/editor/EditorPlayground';
import {editor,root,initial,flattened,saveDocument,setRideType,currentRideType} from './host';
import './upstream/styles.css';
import './retki.css';

let activeMap:any=null, hoverMarker:any=null;
function fitPadding(){
 const drawer=window.document.querySelector('.editor-panel')?.getBoundingClientRect();
 return window.innerWidth<=760
  ? {top:90,right:35,bottom:drawer?window.innerHeight-120-drawer.top+25:280,left:35}
  : {top:90,right:90,bottom:45,left:drawer?drawer.right+40:440};
}
const contributions=new MapGlContributionRegistry();
contributions.register({id:'retki-map',mount({map,getDocument}){
 activeMap=map;
 const attempted = new WeakSet<object>();
 const enrich = (doc:any) => {
  if(!doc.segments.length || routeElevationMetrics(doc) || attempted.has(doc.segments))return;
  attempted.add(doc.segments);const original=doc.segments;
  void (window as any).RetkiRouteVisuals.enrichElevationFromTerrain(map,flattened(doc)).then((result:any)=>{
   if(!result || editor.document.segments!==original)return;
   let cursor=0;const segments=original.map((segment:any)=>{const elevations=result.points.slice(cursor,cursor+segment.geometry.coordinates.length).map((p:any)=>p.elevation);cursor+=segment.geometry.coordinates.length-1;return {...segment,elevations};});
   editor.execute({type:'segments.replace',segments},{history:'ignore'});
  }).catch(()=>{});
 };
 enrich(getDocument());
 const coords=getDocument().segments.flatMap(s=>s.geometry.coordinates);
 if(coords.length>1){const bounds=new(window as any).mapboxgl.LngLatBounds();for(const c of coords)bounds.extend([c.longitude,c.latitude]);map.fitBounds(bounds,{padding:fitPadding(),maxZoom:15,duration:0});}
 // Ctrl/Cmd + wheel to zoom; ordinary page scrolling must not throw the camera away.
 map.scrollZoom.disable();
 const wheel=(event:WheelEvent)=>{if(event.ctrlKey || event.metaKey)map.scrollZoom.enable();else map.scrollZoom.disable();};
 map.getContainer().addEventListener('wheel',wheel,{passive:true,capture:true});
 return {setDocument:enrich,destroy(){map.getContainer().removeEventListener('wheel',wheel,true);hoverMarker?.remove();hoverMarker=null;if(activeMap===map)activeMap=null;}};
}});
function App(){
 const [document,setDocument]=useState(editor.document);
 const [message,setMessage]=useState('');const [saving,setSaving]=useState(false);const [type,changeType]=useState(currentRideType());
 const [theme,setTheme]=useState('outdoors'); const [terrain,setTerrain]=useState(false);
 const [range,setRange]=useState<readonly [number,number] | null>(null);
 const [selecting,setSelecting]=useState(false);
 const profile=useRef<HTMLDivElement>(null);
 const profileControls=useRef<any>(null);
 useEffect(()=>editor.subscribe(()=>setDocument(editor.document)),[]);
 useEffect(()=>changeType(currentRideType(document)),[document.activeVariantId,document.extensions]);
 useEffect(()=>{setRange(null);setSelecting(false);},[document.segments,document.activeVariantId]);
 useEffect(()=>{if(!profile.current)return;const points=flattened(document);profileControls.current=(window as any).RetkiRouteVisuals.renderElevationProfile(profile.current,points,!!routeElevationMetrics(document),(p:any)=>{
  if(!p){hoverMarker?.remove();hoverMarker=null;return;}if(!activeMap)return;
  if(!hoverMarker){const el=window.document.createElement('span');el.className='route-profile-marker';hoverMarker=new(window as any).mapboxgl.Marker({element:el}).setLngLat([p.lng,p.lat]).addTo(activeMap);}else hoverMarker.setLngLat([p.lng,p.lat]);
 },selecting?{onSelectRange:(start:number,end:number)=>setRange([start,end])}:{});},[document.segments,selecting]);
 useEffect(()=>{const m=activeMap;if(!m)return;const apply=()=>{if(terrain&&!m.getSource('retki-dem'))m.addSource('retki-dem',{type:'raster-dem',url:'mapbox://mapbox.mapbox-terrain-dem-v1',tileSize:512,maxzoom:14});m.setTerrain(terrain?{source:'retki-dem',exaggeration:1}:null);m.easeTo({pitch:terrain?55:0});};if(m.isStyleLoaded())apply();else m.once('style.load',apply);},[terrain,theme]);
 const createRenderer=({assets,markerKinds}:any)=>new MapboxRenderer({decorativePatterns:false,fitPadding,waypointStyle:{endpointRadius:8,viaRadius:2.5,startColor:"#285b4d",finishColor:"#285b4d",loopColor:"#285b4d"},accessToken:root.dataset.mapboxToken!,style:MAPBOX_STYLES.outdoors,markerAssets:assets,markerKinds,contributions});
 async function save(){setSaving(true);setMessage('Saving route…');try{await saveDocument();setMessage('Route and all variants saved.');}catch(e){setMessage((e as Error).message);}finally{setSaving(false);}}
 const panelHeader=<header className="retki-editor-heading"><div><p className="eyebrow">Route builder</p><h1>{initial?'Edit route':'Create route'}</h1></div><a href={root.dataset.routesUrl}>All routes</a><p className="retki-editor-intro">Click the map to add stops. Drag the line to reshape it. Select a stop to edit it.</p></header>;
 const panelFooter=<><RouteReview document={document} getMap={()=>activeMap}/><label>Best for<select aria-label="Best for" value={type} onChange={e=>{changeType(e.target.value);setRideType(e.target.value);setMessage('Routing preference changed. New and recalculated legs will use it.');}}><option value="road">Road</option><option value="gravel">Gravel</option><option value="mountain_bike">Mountain bike</option></select></label></>;
 const panelActions=<><button type="button" className="retki-save" disabled={saving || !document.segments.length} onClick={()=>void save()}>{saving?'Saving…':'Save route'}</button>{message&&<p className="retki-save-status" role="status">{message}</p>}</>;
 const mapTools=<><label>Map<select aria-label="Map theme" value={theme} onChange={e=>{setTheme(e.target.value);activeMap?.setStyle((MAPBOX_STYLES as any)[e.target.value]);}}>{['outdoors','streets','satelliteStreets','light','dark'].map(s=><option key={s} value={s}>{s==='satelliteStreets'?'Satellite':s[0].toUpperCase()+s.slice(1)}</option>)}</select></label><button type="button" aria-pressed={terrain} onClick={()=>setTerrain(!terrain)}>3D terrain</button></>;
 return <>
  <a className="retki-editor-close" href={root.dataset.routesUrl?.replace(/\/routes$/, '')} aria-label="Close route builder">×</a>
  <EditorPlayground createRenderer={createRenderer} panelHeader={panelHeader} panelFooter={panelFooter} panelActions={panelActions} mapTools={mapTools}/>
  {document.segments.length>0 && <button type="button" className="retki-profile-add" aria-pressed={selecting} onClick={()=>{if(selecting){setSelecting(false);setRange(null);}else{const total=profileDistance(document);if(total>1){setSelecting(true);setRange([0,Math.min(1,5000/total)]);}}}}>Select section</button>}
  {range && <ProfileSectionEditor document={document} editor={editor} range={range} getMap={()=>activeMap} onRangeChange={(start,end)=>profileControls.current?.setSelection(start,end)} onClose={()=>{setRange(null);setSelecting(false);}} onAdded={()=>{setRange(null);setSelecting(false);setMessage("Section added. Undo is available; save when ready.");}}/>}
  <div ref={profile} id="route-elevation-profile" className="elevation-profile retki-elevation" hidden role="img" aria-label="Route elevation profile"/>
 </>;
}
if(root.dataset.mapboxToken?.trim())createRoot(root).render(<App/>);
else{const notice=window.document.createElement('p');notice.textContent='The map is unavailable. Please try again later.';root.replaceChildren(notice);const back=window.document.createElement('a');back.href=root.dataset.routesUrl!;back.textContent='Return to routes';root.append(back);}
