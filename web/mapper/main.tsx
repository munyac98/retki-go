import {bindPlaybackArrows} from './playback-arrows';
import {rememberMapView,startAtGrantedLocation,storedMapView} from './map-view';
import {paceRouteSplits} from './pace-comparison';
import {presentationKey,readPresentation,type PresentationSettings} from './presentation-settings';
import {RoutePlayback} from './RoutePlayback';
import {createRouteCursor} from './route-cursor';
import {circuitVisuals} from './circuit-visuals';
import {circuitAtPoint} from './circuit-selection';
import {createRangeHighlight,fitRangeCoordinates} from './range-highlight';
import {compactMapLayout} from './panel-drag';
import {Marker,LngLatBounds} from './mapbox-global';
import '../../internal/web/assets/route-flyover.css';
import {activeCircuitLaps,circuitSections} from './circuit';
import {bindMapCircuits} from './map-circuits';
import {analyzeElevation} from './visuals/elevation-analysis';
import {renderElevationProfile} from './visuals/elevation-profile';
import type {ProfileControls} from './visuals/types';
import {createRoot} from 'react-dom/client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {MAPBOX_STYLES} from '@the-mapper/mapbox';
import {MapGlContributionRegistry} from '@the-mapper/map-gl';
import {routeElevationMetrics,routeAnchorOffset} from '@the-mapper/engine';
import {geometryKey} from './surfaces';
import {recoverElevation} from './terrain-elevation';
import {bindProfileHover} from './profile-hover';
import {bindMapSlopes} from './map-slopes';
import {SectionManager} from './SectionManager';
import {DraftRecoveryPrompt} from './DraftRecoveryPrompt';
import {NewRouteDialog} from './NewRouteDialog';
import {ProfileSectionEditor,profileDistance} from './ProfileSectionEditor';
import {ElevationInspector} from './ElevationInspector';
import {elevationRangeCoordinates} from './elevation-range';
import {RouteBuilder} from './upstream/editor/RouteBuilder';
import {createRouteRenderer} from './route-renderer';
import {featureFlags,editor,onCircuitNotice,root,session,startNewRoute,flattened,saveDocument,publishRoute,signedIn,routesURL,signInURL,signInToSave,setRideType,currentRideType,recoverableNewDraft,resolveNewRouteDraft,staleDraftPending} from './host';
import './upstream/styles.css';
import './retki.css';
import '../../internal/web/assets/route-weather.css';
import {RidePlan} from './RidePlan';
import {weatherKey} from './saved-weather';
import {RoutingPreferences} from './RoutingPreferences';
import {routeNameError} from './route-name';
import {ShareRoute} from './ShareRoute';
import {StopsFinder} from './StopsFinder';

let activeMap:any=null, routeCursor:ReturnType<typeof createRouteCursor>|null=null, activeProfileControls:ProfileControls|null=null;
let cursorPlaying=false,playbackArrows:ReturnType<typeof bindPlaybackArrows>|null=null;
const showPlaybackPoint=(point:{lng:number;lat:number}|null)=>routeCursor?.show(point);
const setCursorPlaying=(playing:boolean)=>{cursorPlaying=playing;playbackArrows?.setPlaying(playing);};
const savePresentation=(settings:PresentationSettings)=>{
 const previous=readPresentation(editor.document);
 if(JSON.stringify(previous)===JSON.stringify(settings))return;
 editor.execute({type:'route.extension.set',pluginId:presentationKey,value:settings},{history:'ignore'});
};
const getActiveMap=()=>activeMap;
let profileZoomHighlight:ReturnType<typeof createRangeHighlight>|undefined;
let profileZoomCoordinates:[number,number][]|null=null;
let mapClimbs:ReturnType<typeof bindMapSlopes>|null=null,mapDescents:ReturnType<typeof bindMapSlopes>|null=null;
type ElevationState = 'idle' | 'loading' | 'unavailable';
let elevationState:ElevationState='loading';
let retryElevation:(()=>void)|undefined;
const elevationListeners=new Set<()=>void>();
function setElevationState(state:ElevationState){elevationState=state;for(const listener of elevationListeners)listener();}
function fitPadding(){
 const drawer=window.document.querySelector('.editor-panel')?.getBoundingClientRect();
 if(!compactMapLayout())return {top:90,right:90,bottom:45,left:drawer?drawer.right+40:440};
 const height=window.document.querySelector('.route-map-shell')?.getBoundingClientRect().height||window.innerHeight-120;
 const inspector=window.document.querySelector('.retki-climb-inspector, .retki-range-editor, .retki-section-manager')?.getBoundingClientRect();
 if(window.innerWidth>window.innerHeight&&window.innerHeight<=500){
  if(inspector?.height)return {top:60,right:inspector.width+20,bottom:28,left:24};
  return {top:64,right:58,bottom:28,left:drawer?.height?drawer.right+16:24};
 }
 const occupied=drawer&&drawer.height>0?drawer.height:inspector?.height||0;
 return {top:Math.min(96,height*.25),right:35,bottom:Math.min(occupied+24,height*.4),left:35};
}
const contributions=new MapGlContributionRegistry();
const isBlankRoute=()=>!editor.document.waypoints.length&&!editor.document.segments.length;
contributions.register({id:'retki-map',mount({map,getDocument}){
 activeMap=map;
 const forgetView=rememberMapView(map);
 if(isBlankRoute()){const {lng,lat}=map.getCenter();void startAtGrantedLocation(map,()=>{const c=map.getCenter();return isBlankRoute()&&c.lng===lng&&c.lat===lat;});}
 const arrows=bindPlaybackArrows(map,getDocument);playbackArrows=arrows;arrows.setPlaying(cursorPlaying);
 profileZoomHighlight=createRangeHighlight(map,'retki-profile-zoom');
 if(profileZoomCoordinates)profileZoomHighlight.show(profileZoomCoordinates,'#0f766e');
 const circuits=featureFlags.crits?bindMapCircuits(map,fitPadding):undefined;
 const cursor=createRouteCursor(map,element=>new Marker({element}));routeCursor=cursor;
 mapClimbs=bindMapSlopes(map,'climbs');mapDescents=bindMapSlopes(map,'descents');
 let disposed=false, request:AbortController|undefined;
 let flyover:{update():void;destroy():void}|undefined;
 if(root.getAttribute('data-preview-3d-enabled')==='true')void import('./route-flyover').then(({mountRouteFlyover})=>{if(!disposed)flyover=mountRouteFlyover(map,()=>flattened(getDocument()));});
 let lastSegments:any=null;
 let elevationTimer:ReturnType<typeof setTimeout>|undefined;
 let userMoved=false;
 const trackMove=(event:any)=>{if(event.originalEvent)userMoved=true;};
 map.on('movestart',trackMove);
 const fit=(doc:any)=>{
  const coords=doc.segments.flatMap((s:any)=>s.geometry.coordinates);
  if(coords.length<2)return;
  const bounds=new LngLatBounds();
  for(const c of coords)bounds.extend([c.longitude,c.latitude]);
  map.fitBounds(bounds,{padding:fitPadding(),maxZoom:15,duration:0,retainPadding:false});
 };
 const enrich=(doc:any,force=false)=>{
  if(disposed || (!force && doc.segments===lastSegments))return;
  lastSegments=doc.segments;request?.abort();request=undefined;
  if(!doc.segments.length || routeElevationMetrics(doc)){setElevationState('idle');return;}
  const original=doc.segments, controller=new AbortController();request=controller;
  setElevationState('loading');
  void recoverElevation(map,doc,controller.signal).then(segments=>{
   if(disposed || controller.signal.aborted || editor.document.segments!==original)return;
   if(!segments){setElevationState('unavailable');return;}
   editor.execute({type:'segments.replace',segments},{history:'ignore'});
   setElevationState('idle');
  }).catch(()=>{if(!disposed&&!controller.signal.aborted)setElevationState('unavailable');});
 };
 // Fit before requesting DEM tiles, using the latest recovered document.
 fit(getDocument());enrich(editor.document);
 const unsubscribe=editor.subscribe((doc,change)=>{
  if(change.type==='document.replace' && !userMoved)fit(doc);
 });
 const retry=()=>{fit(editor.document);enrich(editor.document,true);};
 retryElevation=retry;
 const unbindHover=bindProfileHover(map,()=>editor.document,()=>activeProfileControls);
 map.scrollZoom.enable();
 return {setDocument(doc){
  // Let rapid drawing edits settle before scanning the route and requesting terrain tiles.
  clearTimeout(elevationTimer);
  elevationTimer=setTimeout(()=>enrich(editor.document),180);
  circuits?.update(doc);flyover?.update();
 },destroy(){forgetView();arrows.destroy();if(playbackArrows===arrows)playbackArrows=null;profileZoomHighlight?.destroy();profileZoomHighlight=undefined;clearTimeout(elevationTimer);circuits?.destroy();flyover?.destroy();mapClimbs?.destroy();mapClimbs=null;mapDescents?.destroy();mapDescents=null;unbindHover();disposed=true;request?.abort();unsubscribe();map.off('movestart',trackMove);if(retryElevation===retry)retryElevation=undefined;cursor.destroy();if(routeCursor===cursor)routeCursor=null;if(activeMap===map)activeMap=null;}};
}});
function App(){
 const [document,setDocument]=useState(editor.document);
 const presentation=useMemo(()=>readPresentation(document),[document.extensions?.[presentationKey]]);
 const [pendingDraft,setPendingDraft]=useState(recoverableNewDraft);
 const [draftError,setDraftError]=useState('');
 const [saveConflict,setSaveConflict]=useState(false);
 const [newRouteOpen,setNewRouteOpen]=useState(false);
 const [nameValidationAttempt,setNameValidationAttempt]=useState(0);
 const [publication,setPublication]=useState(session.publication);
 const [elevation,setElevation]=useState<ElevationState>(elevationState);
 useEffect(()=>{const listener=()=>setElevation(elevationState);elevationListeners.add(listener);listener();return()=>{elevationListeners.delete(listener);};},[]);
 const [message,setMessage]=useState('');const [saving,setSaving]=useState(false);const [type,changeType]=useState(currentRideType());
 const [saveFeedback,setSaveFeedback]=useState<{kind:'saving'|'success'|'warning'|'error';title:string;detail:string}|null>(null);
 const [circuitNotice,setCircuitNotice]=useState('');
 useEffect(()=>onCircuitNotice(({removed})=>{
  setSaveNoticeOpen(false);
  setCircuitNotice(removed.length===1?`“${removed[0]}” was removed because its loop is no longer on the route.`:`${removed.length} circuits were removed because their loops are no longer on the route.`);
 }),[]);
 useEffect(()=>{if(!circuitNotice)return;const timer=window.setTimeout(()=>setCircuitNotice(''),10_000);return ()=>window.clearTimeout(timer);},[circuitNotice]);
 const [saveNoticeOpen,setSaveNoticeOpen]=useState(false);
 const savedSnapshot=useRef(editor.document);
 useEffect(()=>{
  if(!saveFeedback||saveFeedback.kind==='saving'||saveFeedback.kind==='error'||!saveNoticeOpen)return;
  const timer=window.setTimeout(()=>setSaveNoticeOpen(false),8000);
  return()=>window.clearTimeout(timer);
 },[saveFeedback,saveNoticeOpen]);
 useEffect(()=>{
  if(saveFeedback?.kind==='success'&&document!==savedSnapshot.current){setSaveFeedback(null);setSaveNoticeOpen(false);setMessage('Unsaved changes');}
 },[document,saveFeedback]);
 const [theme,setTheme]=useState('outdoors'); const [terrain,setTerrain]=useState(false);
 const [range,setRange]=useState<readonly [number,number] | null>(null);
 const [rangePurpose,setRangePurpose]=useState<'section'|'circuit'>('section');
 const [selectedCircuitId,setSelectedCircuitId]=useState<string>();
 const [pickingCircuit,setPickingCircuit]=useState(false);
 const [circuitPickError,setCircuitPickError]=useState('');
 const [selecting,setSelecting]=useState(false);
 const [openPanel,setOpenPanel]=useState<'climbs'|'descents'|'steepDrops'|'sections'|null>(null);
 const climbsOpen=openPanel==='climbs',descentsOpen=openPanel==='descents',steepDropsOpen=openPanel==='steepDrops',sectionsOpen=openPanel==='sections';
 const [showClimbs,setShowClimbs]=useState(false);
 const [showDescents,setShowDescents]=useState(false);
 const [selectedSectionId,setSelectedSectionId]=useState<string>();
 const laps=activeCircuitLaps(document);
 const repeats=circuitSections(document);
 const points=useMemo(()=>flattened(document),[document.segments,document.activeVariantId]);
 const comparisonSplits=useMemo(()=>featureFlags.sections?paceRouteSplits(document):[],[document.sections,document.segments,document.activeVariantId]);
 const analysis=useMemo(()=>analyzeElevation(points),[points]);
 useEffect(()=>{mapClimbs?.update(analysis,showClimbs);mapDescents?.update(analysis,showDescents);},[analysis,showClimbs,showDescents]);
 const shape=geometryKey(document);
 const profile=useRef<HTMLDivElement>(null);
 const profileControls=useRef<ProfileControls|null>(null);
 useEffect(()=>editor.subscribe(()=>setDocument(editor.document)),[]);
 useEffect(()=>changeType(currentRideType(document)),[document.activeVariantId,document.extensions]);
 useEffect(()=>{setRange(null);setSelecting(false);setPickingCircuit(false);setOpenPanel(null);setSelectedSectionId(undefined);},[shape,document.activeVariantId]);
 useEffect(()=>{if(!profile.current)return;const controls=renderElevationProfile(profile.current,points,!!routeElevationMetrics(document),p=>{
  if(!cursorPlaying)routeCursor?.show(p);

 },{
  laps,
  onZoomRange:(range,fit)=>{
   profileZoomCoordinates=analysis&&range?elevationRangeCoordinates(analysis,range[0]*analysis.total,range[1]*analysis.total):null;
   if(profileZoomCoordinates)profileZoomHighlight?.show(profileZoomCoordinates,'#0f766e');else profileZoomHighlight?.clear();
   if(fit&&activeMap&&analysis){const coordinates=profileZoomCoordinates??elevationRangeCoordinates(analysis,0,analysis.total);fitRangeCoordinates(activeMap,coordinates,{padding:fitPadding(),duration:250});}
  },
  circuitRepeats:repeats.length>0,circuits:featureFlags.crits?circuitVisuals(document):[],
  ...(selecting?{onSelectRange:(start:number,end:number)=>setRange([start,end])}:{}),
  onToggleSelection:featureFlags.sections?toggleSectionSelection:undefined,
  onToggleClimbs:()=>openInspector(climbsOpen?null:'climbs'),climbsOpen,
  onToggleMapClimbs:()=>setShowClimbs(!showClimbs),mapClimbsVisible:showClimbs,
  onToggleSteepDrops:()=>openInspector(steepDropsOpen?null:'steepDrops'),steepDropsOpen,
  onToggleDescents:()=>openInspector(descentsOpen?null:'descents'),descentsOpen,
  onToggleMapDescents:()=>setShowDescents(!showDescents),mapDescentsVisible:showDescents,
  onManageSections:featureFlags.sections?toggleSections:undefined,sectionsOpen,
 });profileControls.current=controls??null;activeProfileControls=profileControls.current;
  return()=>{controls?.destroy();if(activeProfileControls===controls)activeProfileControls=null;if(profileControls.current===controls)profileControls.current=null;};
 },[points,selecting,climbsOpen,descentsOpen,steepDropsOpen,sectionsOpen,showClimbs,showDescents,laps,repeats,document.style.color]);
 useEffect(()=>{
  const selected=document.sections.find(section=>section.id===selectedSectionId);
  const start=selected&&routeAnchorOffset(document,selected.start),end=selected&&routeAnchorOffset(document,selected.end);
  if(sectionsOpen && start!==undefined && end!==undefined)profileControls.current?.setSelection(start,end);
  else if(!selecting)profileControls.current?.clearSelection();
 },[sectionsOpen,selectedSectionId,document.sections,points]);
 useEffect(()=>{
  const m=activeMap;if(!m)return;
  const apply=()=>{
   if(terrain){
    if(!m.getSource('retki-terrain-dem'))m.addSource('retki-terrain-dem',{type:'raster-dem',url:'mapbox://mapbox.mapbox-terrain-dem-v1',tileSize:512,maxzoom:14});
    m.setTerrain({source:'retki-terrain-dem',exaggeration:1});
   }else{
    m.setTerrain(null);
   }
   m.easeTo({pitch:terrain?55:0});
  };
  m.on('style.load',apply);
  if(m.getLayer('the-mapper-route'))apply();
  return()=>{m.off('style.load',apply);};
 },[terrain,theme]);
 let inspectorKind:'climbs'|'descents'|'steepDrops'='climbs';
 if(descentsOpen)inspectorKind='descents';
 if(steepDropsOpen)inspectorKind='steepDrops';
 const createRenderer=({assets,markerKinds}:any)=>createRouteRenderer({...(isBlankRoute()?storedMapView():undefined),sectionsVisible:featureFlags.sections,fitPadding,accessToken:root.dataset.mapboxToken!,markerAssets:assets,markerKinds,contributions});
 function openInspector(panel:typeof openPanel){
  if((climbsOpen||descentsOpen||steepDropsOpen)&&panel!==openPanel){
   profileControls.current?.zoomTo(0,1);
   if(activeMap&&points.length>1){const bounds=new LngLatBounds();for(const p of points)bounds.extend([p.lng,p.lat]);activeMap.stop();activeMap.fitBounds(bounds,{padding:fitPadding(),maxZoom:15,duration:0,retainPadding:false});}
  }
  setSelecting(false);setPickingCircuit(false);setRange(null);setOpenPanel(panel);
 }
 function toggleSections(){if(!featureFlags.sections)return;openInspector(sectionsOpen?null:'sections');}
 function editSection(id:string){if(!featureFlags.sections)return;setSelectedSectionId(id);openInspector('sections');}
 function toggleSectionSelection(){
  if(!featureFlags.sections)return;
  setRangePurpose('section');setPickingCircuit(false);setSelectedCircuitId(undefined);
  setOpenPanel(null);
  if(selecting){setSelecting(false);setRange(null);return;}
  const total=profileDistance(document),view=profileControls.current?.getViewport();
  if(total>1){setSelecting(true);setRange(view&&(view[0]>0||view[1]<1)?view:[0,Math.min(1,5000/total)]);}
 }
 function selectCircuit(id?:string){
  if(!featureFlags.crits)return;
  const circuit=repeats.find(item=>item.id===id),start=circuit&&routeAnchorOffset(document,circuit.start),end=circuit&&routeAnchorOffset(document,circuit.end);
  setOpenPanel(null);setRangePurpose('circuit');setSelectedCircuitId(id);setSelecting(true);setPickingCircuit(!id);setCircuitPickError('');
  const total=profileDistance(document),view=profileControls.current?.getViewport();
  if(total>1)setRange(start!==undefined&&end!==undefined?[start,end]:view&&(view[0]>0||view[1]<1)?view:[0,Math.min(1,5000/total)]);
 }
 async function save(){
  if(saving)return;
  if(routeNameError(editor.document.name)){setNameValidationAttempt(attempt=>attempt+1);return;}
  setSaving(true);setMessage('');setSaveNoticeOpen(true);
  setSaveFeedback({kind:'saving',title:'Saving route…',detail:'Saving your route and all variants.'});
  try{
   const result=await saveDocument(saveConflict);setSaveConflict(false);savedSnapshot.current=result.savedDocument;
   setPublication(session.publication);
   setSaveFeedback(result.changedDuringSave
    ?{kind:'warning',title:'Saved — newer edits need saving',detail:'Your earlier changes were saved. Save again to keep the edits made while saving.'}
    :{kind:'success',title:'Route saved',detail:'All variants and changes have been saved.'});
  }catch(e){
   if((e as any).status===409||(e as any).status===428)setSaveConflict(true);
   setSaveFeedback({kind:'error',title:'Route wasn’t saved',detail:(e as Error).message||'Please try again. Your edits are still here.'});
  }finally{setSaving(false);}
 }
 function goToNewRoute(){
  try{startNewRoute();}catch(error){setMessage((error as Error).message);}
  setNewRouteOpen(false);
 }
 function requestNewRoute(){
  if(session.dirty)setNewRouteOpen(true);
  else goToNewRoute();
 }
 const saveIcon=saveFeedback&&<span className={`retki-save-icon retki-save-icon--${saveFeedback.kind}`} aria-hidden="true">{saveFeedback.kind==='saving'?<span className="retki-save-spinner"/>:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{saveFeedback.kind==='success'?<path d="m5 12 4 4L19 6"/>:<><path d="M12 8v5"/><path d="M12 17h.01"/><circle cx="12" cy="12" r="10"/></>}</svg>}</span>;
 const panelHeader=<header className="retki-editor-heading"><h1>Retki</h1><nav aria-label="Route navigation"><button type="button" disabled={saving} onClick={requestNewRoute}>New route</button><a href={routesURL}>Your routes</a></nav></header>;
 const routingPreferences=<RoutingPreferences value={type} onChange={value=>{changeType(value);setRideType(value);setMessage('Routing preference changed. New and recalculated legs will use it.');}}/>;
 const publishControls=(session.routeID
  ?<ShareRoute publication={publication} publish={publishRoute} onChange={setPublication}/>
  :<button type="button" className="retki-share__direct" disabled title="Save the route before sharing">Share</button>);
 const panelActions=<><button type="button" className="retki-save" disabled={saving || !document.segments.length} aria-busy={saving} onClick={()=>void save()}>{saving?'Saving…':saveConflict?'Save as a new route':saveFeedback?.kind==='success'?'✓ Saved':'Save route'}</button>{saveFeedback&&(saveFeedback.kind==='error'||saveFeedback.kind==='warning')&&<div className={`retki-save-result retki-save-result--${saveFeedback.kind}`}>{saveIcon}<span>{saveFeedback.title}</span></div>}{!saveFeedback&&message&&<p className="retki-save-status" role="status">{message}</p>}{publishControls}{!signedIn&&<p className="retki-guest-note">Saved in this browser. <a href={signInURL()} onClick={e=>{e.preventDefault();void signInToSave();}}>Sign in</a> to keep it on every device.</p>}</>;
 const mapTools=<><label>Map<span className="map-theme-select"><select aria-label="Map theme" value={theme} onChange={e=>{setTheme(e.target.value);activeMap?.setStyle((MAPBOX_STYLES as any)[e.target.value]);}}>{['outdoors','streets','satelliteStreets','light','dark'].map(s=><option key={s} value={s}>{s==='satelliteStreets'?'Satellite':s[0].toUpperCase()+s.slice(1)}</option>)}</select><svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m5 7.5 5 5 5-5" strokeLinecap="round" strokeLinejoin="round"/></svg></span></label><button type="button" aria-pressed={terrain} onClick={()=>setTerrain(!terrain)}>3D terrain</button></>;
 return <>
  {newRouteOpen&&<NewRouteDialog onCancel={()=>setNewRouteOpen(false)} onConfirm={goToNewRoute}/>}
  {circuitNotice&&<div className="retki-save-notice retki-save-result--warning" role="status" aria-atomic="true">
   <div><strong>Circuit removed</strong><p>{circuitNotice}</p></div>
   <button type="button" className="retki-notice-action" onClick={()=>{editor.undo();setCircuitNotice('');}}>Undo</button>
   <button type="button" aria-label="Dismiss" onClick={()=>setCircuitNotice('')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
  </div>}
  {saveFeedback&&saveNoticeOpen&&<div className={`retki-save-notice retki-save-result--${saveFeedback.kind}`} role={saveFeedback.kind==='error'?'alert':'status'} aria-atomic="true">
   {saveIcon}<div><strong>{saveFeedback.title}</strong><p>{saveFeedback.detail}</p></div>
   {saveFeedback.kind!=='saving'&&<button type="button" aria-label="Dismiss save notification" onClick={()=>setSaveNoticeOpen(false)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>}
  </div>}
  {pendingDraft&&<DraftRecoveryPrompt stale={staleDraftPending()} name={pendingDraft.name} error={draftError} onChoose={restore=>{
   try{const stale=staleDraftPending();resolveNewRouteDraft(restore);if(stale&&restore)setSaveConflict(true);setPendingDraft(undefined);setDraftError('');if(restore)setMessage(stale?'Older local edits restored. Save as a new route to keep both versions.':'Draft restored. Save to create this route.');}
   catch{setDraftError('This draft could not be restored. Start fresh to open an empty route.');}
  }}/>}
  <a className="retki-editor-close" href={routesURL} aria-label="Close route builder">×</a>
  <RouteBuilder nameValidationAttempt={nameValidationAttempt} playback={featureFlags.memeMode?<RoutePlayback fitPadding={fitPadding} comparisonSplits={comparisonSplits} musicEnabled={featureFlags.memeMusic} key={document.id} presentation={presentation} onPresentationChange={savePresentation} getMap={getActiveMap} points={points} onPoint={showPlaybackPoint} onPlaying={setCursorPlaying}/>:undefined} onPickCircuit={pickingCircuit?coordinate=>{
   const selected=circuitAtPoint(document,coordinate);
   if(!selected){setCircuitPickError('No complete loop found here. Click where the route enters and leaves the loop. If it doesn’t return there yet, draw one complete lap first.');return;}
   setRange(selected);setPickingCircuit(false);setCircuitPickError('');
  }:undefined} onEditSection={editSection} onSelectCircuit={selectCircuit} createRenderer={createRenderer} panelHeader={panelHeader} routingPreferences={routingPreferences} ridePlan={<RidePlan key={document.activeVariantId || 'primary'} onChange={plan=>{const doc=editor.document;if(doc.activeVariantId!==document.activeVariantId)return;editor.execute({type:'route.extension.set',pluginId:weatherKey,value:{...doc.extensions?.[weatherKey],[doc.activeVariantId || 'primary']:plan}},{history:'ignore'});}} route={document} getMap={getActiveMap} rideType={type} api={root.dataset.routesApi||'/api/routes'}/>} stopFinder={(planner,markersVisible)=><StopsFinder markersVisible={markersVisible} planner={planner} route={document} editor={editor} api={root.dataset.routesApi||'/api/routes'} getMap={getActiveMap}/>} panelActions={panelActions} mapTools={mapTools}/>
  {featureFlags.sections&&sectionsOpen&&<SectionManager document={document} editor={editor} selectedId={selectedSectionId} onSelect={setSelectedSectionId} onAdd={toggleSectionSelection} onClose={()=>setOpenPanel(null)}/>}
  {(climbsOpen||descentsOpen||steepDropsOpen)&&analysis&&<ElevationInspector key={openPanel} kind={inspectorKind} analysis={analysis} showRanges={descentsOpen?showDescents:showClimbs} onToggleMapRanges={()=>descentsOpen?setShowDescents(!showDescents):setShowClimbs(!showClimbs)} getMap={()=>activeMap} onClose={()=>openInspector(null)} onInspect={(start,end)=>{
   profileControls.current?.zoomTo(start/analysis.total,end/analysis.total,{gradient:true});
   if(activeMap)fitRangeCoordinates(activeMap,elevationRangeCoordinates(analysis,start,end),{padding:fitPadding(),duration:0});

  }}/>}
  {range && (rangePurpose==='circuit'?featureFlags.crits:featureFlags.sections) && <ProfileSectionEditor key={`${rangePurpose}:${selectedCircuitId||'new'}`} purpose={rangePurpose} circuitId={selectedCircuitId} pickingCircuit={pickingCircuit} circuitPickError={circuitPickError} onPickCircuit={()=>{setPickingCircuit(true);setCircuitPickError('');}} analysis={analysis} document={document} editor={editor} range={range} getMap={()=>activeMap} onRangeChange={(start,end)=>{if(start===null||end===null)profileControls.current?.clearSelection();else profileControls.current?.setSelection(start,end);}} onClose={()=>{setRange(null);setSelecting(false);setPickingCircuit(false);}} onAdded={()=>{setRange(null);setSelecting(false);setPickingCircuit(false);setMessage(`${rangePurpose==='circuit'?'Circuit updated':'Section added'}. Undo is available; save when ready.`);}}/>}
  {document.segments.length>0 && !routeElevationMetrics(document) && <section className="retki-elevation-message" aria-label="Route elevation status">
   <div className="elevation-profile__header"><span className="elevation-profile__title">Elevation</span><div className="elevation-profile__actions">{featureFlags.sections&&<>
    <button type="button" aria-label="Select section" aria-pressed={selecting} onClick={toggleSectionSelection}>Add section</button>
    <button type="button" aria-label="Manage sections" aria-pressed={sectionsOpen} onClick={toggleSections}>Manage sections</button>
   </>}</div></div>
   <div className="retki-elevation-status"><p role="status">{elevation==='loading'?'Loading terrain elevation…':'No elevation data is available for this route yet.'}</p>{elevation!=='loading'&&<button type="button" onClick={()=>retryElevation?.()}>Retry elevation</button>}</div>
  </section>}
  <div ref={profile} id="route-elevation-profile" className="elevation-profile retki-elevation" hidden role="region" aria-label="Route elevation profile"/>
 </>;
}
if(root.dataset.mapboxToken?.trim())createRoot(root).render(<App/>);
else{const notice=window.document.createElement('p');notice.textContent='The map is unavailable. Please try again later.';root.replaceChildren(notice);const back=window.document.createElement('a');back.href=root.dataset.routesUrl!;back.textContent='Return to routes';root.append(back);}
