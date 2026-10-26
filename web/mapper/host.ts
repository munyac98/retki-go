import {activeCircuitLaps,circuitLaps,circuitSections,circuitRepeatOptions} from './circuit';
import {documentFromSavedRoute, fromLegacy, flattened, point} from "./route-document";
export {flattened} from "./route-document";
import {geometryKey,surfaceReport,reportFacts,rememberSurfaceReport,routedSurfaceReport,hashedSurfaceReport} from "./surfaces";
import { RouteEditor, coordinate, routeDistanceMeters, routeAnchorOffset, type RouteDocument, type RoutingProvider, type RouteDocumentStore, type GeocodingProvider, type RouteEnrichmentProvider } from '@the-mapper/engine';

export const root = document.getElementById('route-builder')!;
export const surfaceAnalysisAvailable = root.dataset.surfaceAnalysisEnabled === 'true';
export const initial = JSON.parse(document.getElementById('route-initial')?.textContent || 'null');
let routeID: string | null = initial?.ID || null;
let revision = initial?.Revision || 0;
let creationKey=crypto.randomUUID();
let creationConflict=false;
const draftWriter=crypto.randomUUID();
let rideType = initial?.RideType || 'road';
const library = `/api/manage/rides/${root.dataset.rideId}/routes`;
let baseline = JSON.stringify(initial);
export const editor = new RouteEditor(documentFromSavedRoute(initial));
export function currentRideType(doc:RouteDocument=editor.document):string {
 const profiles=doc.extensions?.['retki.routing'] as any;let active=doc.activeVariantId;
 for(let i=0;active && i<12;i++){if(['road','gravel','mountain_bike'].includes(profiles?.[active]))return profiles[active];active=doc.variants?.find(v=>v.id===active)?.sourceVariantId;}
 return ['road','gravel','mountain_bike'].includes(profiles?.primary)?profiles.primary:rideType;
}
if(!editor.document.extensions?.['retki.routing'])editor.execute({type:'route.extension.set',pluginId:'retki.routing',value:{primary:rideType}},{history:'ignore'});
editor.subscribe((doc,change)=>{
 const added=change.type==='command' && (change.command.type==='variant.add'||change.command.type==='variant.branch.add');
 const live=new Set(['primary',...(doc.variants||[]).map(v=>v.id)]);
 const retained=(plugin:string)=>Object.fromEntries(Object.entries(doc.extensions?.[plugin]||{}).filter(([id])=>live.has(id)));
 if(added)editor.execute({type:'route.extension.set',pluginId:'retki.circuit',value:{...retained('retki.circuit'),[doc.activeVariantId || 'primary']:circuitLaps(doc)}},{history:'ignore'});
 if(added)editor.execute({type:'route.extension.set',pluginId:'retki.circuitSections',value:{...retained('retki.circuitSections'),[doc.activeVariantId || 'primary']:circuitSections(doc)}},{history:'ignore'});
 if(!doc.extensions?.['retki.routing'] || added)editor.execute({type:'route.extension.set',pluginId:'retki.routing',value:{...(doc.extensions?.['retki.routing'] || {primary:rideType}),[doc.activeVariantId || 'primary']:currentRideType(doc)}},{history:'ignore'});
});

// Drafts may predate terrain enrichment. Reuse heights only for identical
// saved geometry; stale heights must never migrate onto a reshaped leg.
const savedElevationSegments = new Map<string, readonly number[]>();
function segmentLists(doc:any):any[][] {
 return [doc.segments || [],doc.variantNetwork?.segments || [],...(doc.variants || []).map((v:any)=>v.path?.segments || [])];
}
for(const segments of segmentLists(editor.document))for(const segment of segments){
 if(segment.elevations?.length===segment.geometry.coordinates.length && segment.elevations.every(Number.isFinite))savedElevationSegments.set(JSON.stringify(segment.geometry.coordinates),segment.elevations);
}
function restoreSavedElevations(doc:any){
 for(const segments of segmentLists(doc))for(const segment of segments){
  if(segment.elevations?.length===segment.geometry.coordinates.length && segment.elevations.every(Number.isFinite))continue;
  const saved=savedElevationSegments.get(JSON.stringify(segment.geometry.coordinates));
  if(saved)segment.elevations=[...saved];
 }
 return doc;
}
function draftKey(){return `retki.mapper-draft.${root.dataset.rideId}.${routeID || 'new'}`;}
function storedDraft(){
 try {
  const value=JSON.parse(localStorage.getItem(draftKey()) || 'null');
  return typeof value?.baseline==='string' && value.document?.schemaVersion===1 && Array.isArray(value.document.waypoints) && Array.isArray(value.document.segments) ? value : undefined;
 }catch{return undefined;}
}
function clearOwnedDraft(document?:RouteDocument){
 const stored=storedDraft();
 if(stored?.writer===draftWriter || (document&&JSON.stringify(stored?.document)===JSON.stringify(document)))localStorage.removeItem(draftKey());
}
function readDraft(){const value=storedDraft();return value?.baseline===baseline?value.document as RouteDocument:undefined;}
let pendingStaleDraft=routeID&&storedDraft()?.baseline!==baseline?storedDraft():undefined;
export function staleDraftPending(){return !!pendingStaleDraft;}
let pendingNewDraft = !routeID ? readDraft() : undefined;
if(pendingNewDraft && !pendingNewDraft.waypoints.length && !pendingNewDraft.segments.length)pendingNewDraft=undefined;
let hasWrittenNewDraft=false;
export function recoverableNewDraft(){return pendingNewDraft || pendingStaleDraft?.document;}
export function resolveNewRouteDraft(restore:boolean){
 if(pendingStaleDraft){
  if(restore){
   const value=pendingStaleDraft;
   const older=JSON.parse(value.baseline);
   if(older?.ID!==routeID)throw new Error("This draft does not match the route.");
   baseline=value.baseline;revision=older.Revision || 0;
   if(value.creationKey)creationKey=value.creationKey;
   editor.replaceDocument(restoreSavedElevations(value.document));
  }else {try{localStorage.removeItem(draftKey());}catch{}}
  pendingStaleDraft=undefined;return;
 }
 const draft=pendingNewDraft;
 if(restore && storedDraft()?.creationKey)creationKey=storedDraft().creationKey;
 if(restore && draft){editor.replaceDocument(restoreSavedElevations(draft));hasWrittenNewDraft=true;}
 if(!restore){try{localStorage.removeItem(draftKey());}catch{/* Storage failure must not block starting a route. */}hasWrittenNewDraft=false;}
 pendingNewDraft=undefined;
}
export const draftStore: RouteDocumentStore = {
 async load(){return routeID ? restoreDraft() : undefined;},
 async save(document){
  // A newly opened empty editor must not overwrite unfinished work while its
  // owner chooses whether to restore it. New routes never restore implicitly.
  if(pendingStaleDraft)return;
  if(!routeID){
   if(pendingNewDraft)return;
   if(!document.waypoints.length && !document.segments.length){
    if(hasWrittenNewDraft){localStorage.removeItem(draftKey());hasWrittenNewDraft=false;}
    return;
   }
  }
  if(routeID&&JSON.stringify(document)===savedDocument){clearOwnedDraft(document);return;}
  localStorage.setItem(draftKey(),JSON.stringify({baseline,creationKey,writer:draftWriter,document}));
  if(!routeID)hasWrittenNewDraft=true;
 },
 async remove(){clearOwnedDraft(editor.document);},
};
function restoreDraft(){const draft=readDraft();return draft ? restoreSavedElevations(draft) : undefined;}
window.addEventListener('pagehide',()=>{void draftStore.save(editor.document).catch(()=>{});});
export const geocoder: GeocodingProvider = { id:'mapbox',async search(request,context){
 const params=new URLSearchParams({q:request.query,limit:String(Math.min(request.limit || 5,5)),access_token:root.dataset.mapboxToken!});
 const response=await fetch(`https://api.mapbox.com/search/geocode/v6/forward?${params}`,{signal:context?.signal,cache:'no-store'});
 if(!response.ok) throw new Error('Place search is unavailable. Try again.');
 const data=await response.json();return (data.features || []).map((f:any)=>({id:f.id,label:f.properties.full_address || f.properties.name,coordinate:coordinate(f.geometry.coordinates[0],f.geometry.coordinates[1])}));
} };
export const createRoutingProvider = (): RoutingProvider => ({ get id(){return `retki-${currentRideType()}`;},capabilities:{maximumWaypoints:50,elevation:true,alternatives:false},async route(request,context){
 if(request.waypoints.length>50) throw new Error('A route can contain up to 50 stops.');
 const response=await fetch(root.dataset.snapUrl!,{method:'POST',headers:{'Content-Type':'application/json'},signal:context?.signal,body:JSON.stringify({points:request.waypoints.map(c=>point(c)),rideType:currentRideType()})});
 const result=await response.json();if(!response.ok) throw new Error(result.error || 'A cycling route could not be found.');
 rememberSurfaceReport(result.surface);
 const points=result.points.map((p:any)=>({coordinate:coordinate(p.lng,p.lat),elevation:p.elevation}));
 // The planner requests individual legs; retain the route shape and its elevations.
 const geometry={type:'LineString' as const,coordinates:points.map((p:any)=>p.coordinate)};
 const elevations=points.every((p:any)=>Number.isFinite(p.elevation))?points.map((p:any)=>p.elevation):undefined;
 const leg={geometry,distanceMeters:result.distanceMeters,...(elevations?{elevations}:{})};
 const split=fromLegacy({Geometry:result.points.map((p:any)=>[p.lng,p.lat,p.elevation]),Waypoints:request.waypoints.map(c=>point(c))},'routed');
 const legs=split.segments.map(s=>({geometry:s.geometry,distanceMeters:s.distanceMeters,elevations:s.elevations}));
 return {routes:[{...leg,legs}]};
} });

export const createEnrichmentProvider = (): RouteEnrichmentProvider => ({id:'retki',async enrich(document,context){
 if(!surfaceAnalysisAvailable)throw new Error('Surface detection is not enabled yet.');
 const native=routedSurfaceReport(document);
 let result:any;
 if(native?.complete)result=await hashedSurfaceReport(document,native.report);
 else{
  const response=await fetch(`${library}/surface`,{method:'POST',headers:{'Content-Type':'application/json'},signal:context?.signal,body:JSON.stringify({points:flattened(document)})});
  result=await response.json();if(!response.ok)throw new Error(result.error || 'Surface analysis is unavailable.');
 }
 rememberSurfaceReport(result);
 if(!context?.signal?.aborted && geometryKey(editor.document)===geometryKey(document) && editor.document.activeVariantId===document.activeVariantId)editor.execute({type:'route.extension.set',pluginId:'retki.surfaces',value:{...(editor.document.extensions?.['retki.surfaces'] || {}),[document.activeVariantId || 'primary']:{geometry:geometryKey(document),report:result}}},{history:'ignore'});
 return {facts:reportFacts(document,result) || []};
} });
function legacySnapshot(doc:RouteDocument){
 const repeatOptions=circuitRepeatOptions(doc),circuits=circuitSections(doc).map((section,i)=>({id:section.id,name:section.name,...repeatOptions.repeats[i]}));
 const points=flattened(doc);const distance=routeDistanceMeters(doc);
 const style=doc.style;const direction=style.direction;
 const guides=doc.annotationTypes.map(t=>({id:t.id,label:t.label.slice(0,32),color:t.color}));
 const sections=doc.sections.flatMap(s=>{const startM=(routeAnchorOffset(doc,s.start) || 0)*distance,endM=(routeAnchorOffset(doc,s.end) || 0)*distance;return endM>startM?[{id:s.id,guideId:s.annotationTypeId || 'custom',label:(s.name || '').slice(0,80),startM,endM}]:[];});
 const markers=doc.markers.map(m=>({id:m.id,type:m.kind==='water'?'WATER':m.kind==='hazard'?'CAUTION':'REGROUP',label:(m.label || '').slice(0,80),distanceM:(routeAnchorOffset(doc,m.anchor) || 0)*distance}));
 return {points,waypoints:doc.waypoints.map(w=>point(w.coordinate)),rideType:currentRideType(doc),annotations:{version:2,laps:activeCircuitLaps(doc),circuits,guides,sections,markers,...(surfaceReport(doc)?{surface:surfaceReport(doc)}:{}),appearance:{color:style.color || '#2563eb',width:Math.max(3,Math.min(9,Math.round(style.width || 6))),directionIcon:direction?.enabled===false?'none':['arrow','chevron','triangle'].includes(direction?.icon || '')?direction!.icon:'arrow',pattern:style.dash?.length?'dashed':'solid',gradient:'none'}}};
}
function savePayload(){
 const document=editor.document;const clone=new RouteEditor(document);const entries=document.variants || [];
 const variants=entries.length?entries.map(v=>{clone.execute({type:'variant.select',variantId:v.id},{history:'ignore'});const d=clone.document;return {id:v.id,name:v.name.slice(0,100),sourceVariantId:v.sourceVariantId,path:legacySnapshot(d)};}):[{id:'primary',name:document.name,path:legacySnapshot(document)}];
 for(const v of variants){if(v.path.points.length<2 || v.path.waypoints.length<2 || v.path.waypoints.length>50)throw new Error('Complete each route variant before saving.');}
 return {revision,creationKey,name:document.name.trim(),...variants[0].path,variants:{version:1,activeVariantId:document.activeVariantId || 'primary',variants,mapperDocument:document}};
}
let saveInFlight: Promise<any> | undefined;
let savedDocument = JSON.stringify(editor.document);
export function hasUnsavedChanges(){return JSON.stringify(editor.document)!==savedDocument;}
window.addEventListener('beforeunload', event=>{if(hasUnsavedChanges()){event.preventDefault();event.returnValue='';}});
export function saveDocument(asCopy=false){
 if(saveInFlight)return saveInFlight;
 if(asCopy&&creationConflict){creationKey=crypto.randomUUID();creationConflict=false;}
 saveInFlight=saveCurrentDocument(asCopy).finally(()=>{saveInFlight=undefined;});
 return saveInFlight;
}
async function saveCurrentDocument(asCopy:boolean){
 const documentAtSave=editor.document;
 const payload=savePayload();const body=JSON.stringify(payload);if(new TextEncoder().encode(body).length>1048576)throw new Error('This route exceeds the 1 MiB save limit.');
 const response=await fetch(routeID&&!asCopy?`${library}/${routeID}`:library,{method:routeID&&!asCopy?'PUT':'POST',headers:{'Content-Type':'application/json'},body});
 const result=await response.json();if(!response.ok){
  if(response.status===409&&(!routeID||asCopy))creationConflict=true;
  throw Object.assign(new Error(result.error || 'The route could not be saved.'),{status:response.status});
 }
 try{clearOwnedDraft(documentAtSave);}catch{}routeID=result.route.ID;revision=result.route.Revision;creationKey=crypto.randomUUID();baseline=JSON.stringify(result.route);
 savedDocument=JSON.stringify(documentAtSave);
 try { localStorage.setItem('retki:route-library-updated', String(Date.now())); } catch {}
 window.history.replaceState(null,'',result.editURL);await draftStore.save(editor.document).catch(()=>{});
 return {...result,changedDuringSave:editor.document!==documentAtSave};
}
export function setRideType(value:string){rideType=value;const doc=editor.document;editor.execute({type:"route.extension.set",pluginId:"retki.routing",value:{...(doc.extensions?.["retki.routing"] || {}),[doc.activeVariantId || "primary"]:value}});}
