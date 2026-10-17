import {geometryKey,surfaceReport,reportFacts} from "./surfaces";
import { RouteEditor, createRouteDocument, coordinate, coordinateDistanceMeters, lineDistanceMeters, nearestRouteAnchor, routeDistanceMeters, routeAnchorOffset, routeOffsetAnchor, routeElevationMetrics, type RouteDocument, type RoutingProvider, type RouteDocumentStore, type GeocodingProvider, type RouteEnrichmentProvider } from '@the-mapper/engine';

export const root = document.getElementById('route-builder')!;
export const surfaceAnalysisAvailable = root.dataset.surfaceAnalysisEnabled === 'true';
export const initial = JSON.parse(document.getElementById('route-initial')?.textContent || 'null');
export let routeID: string | null = initial?.ID || null;
export let rideType = initial?.RideType || 'road';
const library = `/api/manage/rides/${root.dataset.rideId}/routes`;
let baseline = JSON.stringify(initial);
const id = () => crypto.randomUUID();
const toCoordinate = (p: any) => coordinate(p.lng ?? p[0], p.lat ?? p[1]);
const point = (c: any, elevation?: number) => ({ lng: c.longitude, lat: c.latitude, ...(Number.isFinite(elevation) ? { elevation } : {}) });

function styleFromLegacy(a: any) {
 const style = a?.appearance || {};
 const colors: Record<string, string[]> = { sunset:['#6d28d9','#db2777','#f97316','#facc15'], ocean:['#0f766e','#0891b2','#2563eb','#312e81'], forest:['#14532d','#16a34a','#84cc16','#facc15'] };
 return { color:style.color || '#285b4d', width:style.width || 6, direction:{enabled:style.directionIcon !== 'none',icon:style.directionIcon || 'chevron',size:.95,spacing:160},
  ...(style.pattern==='dashed'?{dash:[2,2]}:style.pattern==='dotted'?{dash:[.25,1.5]}:{}),
  ...(colors[style.gradient]?{gradient:colors[style.gradient].map((color,i,all)=>({color,offset:i/(all.length-1)}))}:{}),
 };
}
export function fromLegacy(source: any, documentID: string): RouteDocument {
 const doc: any = { ...createRouteDocument({id:documentID,name:source.Name || 'Untitled route'}), style:styleFromLegacy(source.Annotations) };
 const geometry = (source.Geometry || []).map((p:any)=>({ coordinate:toCoordinate(p), elevation:p.elevation ?? p[2] }));
 if (geometry.length<2) return doc;
 let stops=source.Waypoints || [];
 if (stops.length<2) { const step=Math.max(1,Math.ceil(geometry.length/49)); stops=geometry.filter((_:any,i:number)=>i%step===0 || i===geometry.length-1).map((p:any)=>point(p.coordinate)); }
 const first=toCoordinate(stops[0]),last=toCoordinate(stops.at(-1));
 doc.closed=stops.length>2 && coordinateDistanceMeters(first,last)<1;
 if(doc.closed)stops=stops.slice(0,-1);
 doc.waypoints=stops.map((p:any)=>({id:id(),coordinate:toCoordinate(p)}));
 let previous=0;
 doc.segments=[];
 for (let i=1;i<(doc.closed?doc.waypoints.length+1:doc.waypoints.length);i++) {
  let end=geometry.length-1;
  if(i<(doc.closed?doc.waypoints.length:doc.waypoints.length-1)) { let best=Infinity; for(let n=previous;n<geometry.length;n++){ const d=coordinateDistanceMeters(geometry[n].coordinate,doc.waypoints[i].coordinate); if(d<best){best=d;end=n;} } }
  const part=geometry.slice(previous,end+1); if(part.length<2) part.push(part[0] || geometry[previous]);
  const line={type:'LineString',coordinates:part.map((p:any)=>p.coordinate)};
  doc.segments.push({id:id(),startWaypointId:doc.waypoints[i-1].id,endWaypointId:doc.waypoints[i%doc.waypoints.length].id,geometry:line,distanceMeters:lineDistanceMeters(line),source:{providerId:'saved'},...(part.every((p:any)=>Number.isFinite(p.elevation))?{elevations:part.map((p:any)=>p.elevation)}:{})});
  previous=end;
 }
 const a=source.Annotations || {}; const distance=routeDistanceMeters(doc);
 doc.annotationTypes=(a.guides || []).map((g:any)=>({id:g.id,label:g.label,color:g.color}));
 doc.sections=(a.sections || []).flatMap((s:any)=>{const start=routeOffsetAnchor(doc,s.startM/distance),end=routeOffsetAnchor(doc,s.endM/distance);return start&&end?[{id:s.id,start,end,annotationTypeId:s.guideId,name:s.label}]:[];});
 doc.markers=(a.markers || []).flatMap((m:any)=>{const anchor=routeOffsetAnchor(doc,m.distanceM/distance);return anchor?[{id:m.id,anchor,label:m.label,kind:({REGROUP:'regroup',WATER:'water',CAUTION:'hazard'} as any)[m.type] || 'regroup'}]:[];});
 if(a.surface)doc.extensions={'retki.surfaces':{primary:{geometry:geometryKey(doc),report:a.surface}}};
 return doc;
}
function initialDocument(): RouteDocument {
 if(initial?.Variants?.mapperDocument) return initial.Variants.mapperDocument;
 const key=routeID || 'new'; let doc:any=fromLegacy(initial || {},key);
 if(initial?.Variants?.version===1 && initial.Variants.variants?.length){
  const entries=initial.Variants.variants;
  doc.variants=entries.map((v:any,i:number)=>{
   const d=i===0?doc:fromLegacy({Name:v.name,RideType:v.path.rideType,Geometry:v.path.points.map((p:any)=>[p.lng,p.lat,p.elevation]),Waypoints:v.path.waypoints,Annotations:v.path.annotations},key);
   return {id:v.id,name:i===0?initial.Name:v.name,sourceVariantId:v.sourceVariantId,color:d.style.color,style:d.style,path:{closed:d.closed,geometryLocked:d.geometryLocked,waypoints:d.waypoints,segments:d.segments,sections:d.sections,markers:d.markers}};
  });
  doc.activeVariantId=initial.Variants.activeVariantId;
  doc.extensions={...doc.extensions,"retki.routing":{primary:initial.RideType,...Object.fromEntries(entries.map((v:any)=>[v.id,v.path.rideType]))}};
 }
 return doc;
}
export const editor = new RouteEditor(initialDocument());
export function currentRideType(doc:RouteDocument=editor.document):string {
 const profiles=doc.extensions?.['retki.routing'] as any;let active=doc.activeVariantId;
 for(let i=0;active && i<12;i++){if(['road','gravel','mountain_bike'].includes(profiles?.[active]))return profiles[active];active=doc.variants?.find(v=>v.id===active)?.sourceVariantId;}
 return ['road','gravel','mountain_bike'].includes(profiles?.primary)?profiles.primary:rideType;
}
if(!editor.document.extensions?.['retki.routing'])editor.execute({type:'route.extension.set',pluginId:'retki.routing',value:{primary:rideType}},{history:'ignore'});
editor.subscribe((doc,change)=>{
 const added=change.type==='command' && (change.command.type==='variant.add'||change.command.type==='variant.branch.add');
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
export const draftStore: RouteDocumentStore = {
 async load(){try{const value=JSON.parse(localStorage.getItem(draftKey()) || 'null');return value?.baseline===baseline && value.document ? restoreSavedElevations(value.document) : undefined;}catch{return undefined;}},
 async save(document){ localStorage.setItem(draftKey(),JSON.stringify({baseline,document})); },
 async remove(){localStorage.removeItem(draftKey());},
};
window.addEventListener('pagehide',()=>{void draftStore.save(editor.document).catch(()=>{});});
export const geocoder: GeocodingProvider = { id:'mapbox',async search(request,context){
 const params=new URLSearchParams({q:request.query,limit:String(Math.min(request.limit || 5,5)),access_token:root.dataset.mapboxToken!});
 const response=await fetch(`https://api.mapbox.com/search/geocode/v6/forward?${params}`,{signal:context?.signal});
 if(!response.ok) throw new Error('Place search is unavailable. Try again.');
 const data=await response.json();return (data.features || []).map((f:any)=>({id:f.id,label:f.properties.full_address || f.properties.name,coordinate:coordinate(f.geometry.coordinates[0],f.geometry.coordinates[1])}));
} };
export const createRoutingProvider = (): RoutingProvider => ({ get id(){return `retki-${currentRideType()}`;},capabilities:{maximumWaypoints:50,elevation:true,alternatives:false},async route(request,context){
 if(request.waypoints.length>50) throw new Error('A route can contain up to 50 stops.');
 const response=await fetch(root.dataset.snapUrl!,{method:'POST',headers:{'Content-Type':'application/json'},signal:context?.signal,body:JSON.stringify({points:request.waypoints.map(c=>point(c)),rideType:currentRideType()})});
 const result=await response.json();if(!response.ok) throw new Error(result.error || 'A cycling route could not be found.');
 const points=result.points.map((p:any)=>({coordinate:coordinate(p.lng,p.lat),elevation:p.elevation}));
 // The planner requests individual legs; retain the route shape and its elevations.
 const geometry={type:'LineString' as const,coordinates:points.map((p:any)=>p.coordinate)};
 const elevations=points.every((p:any)=>Number.isFinite(p.elevation))?points.map((p:any)=>p.elevation):undefined;
 const leg={geometry,distanceMeters:result.distanceMeters,...(elevations?{elevations}:{})};
 const split=fromLegacy({Geometry:result.points.map((p:any)=>[p.lng,p.lat,p.elevation]),Waypoints:request.waypoints.map(c=>point(c))},'routed');
 const legs=split.segments.map(s=>({geometry:s.geometry,distanceMeters:s.distanceMeters,elevations:s.elevations}));
 return {routes:[{...leg,legs}]};
} });
export function flattened(doc: RouteDocument){
 return doc.segments.flatMap((s,i)=>s.geometry.coordinates.slice(i?1:0).map((c,j)=>point(c,s.elevations?.[j+(i?1:0)])));
}
export const createEnrichmentProvider = (): RouteEnrichmentProvider => ({id:'retki',async enrich(document,context){
 if(!surfaceAnalysisAvailable)throw new Error('Surface detection is not enabled yet.');
 const response=await fetch(`${library}/surface`,{method:'POST',headers:{'Content-Type':'application/json'},signal:context?.signal,body:JSON.stringify({points:flattened(document)})});
 const result=await response.json();if(!response.ok)throw new Error(result.error || 'Surface analysis is unavailable.');
 if(editor.document.segments===document.segments)editor.execute({type:'route.extension.set',pluginId:'retki.surfaces',value:{...(document.extensions?.['retki.surfaces'] || {}),[document.activeVariantId || 'primary']:{geometry:geometryKey(document),report:result}}});
 return {facts:reportFacts(document,result) || []};
} });
function legacySnapshot(doc:RouteDocument){
 const points=flattened(doc);const distance=routeDistanceMeters(doc);
 const style=doc.style;const direction=style.direction;
 const guides=doc.annotationTypes.map(t=>({id:t.id,label:t.label.slice(0,32),color:t.color}));
 const sections=doc.sections.flatMap(s=>{const startM=(routeAnchorOffset(doc,s.start) || 0)*distance,endM=(routeAnchorOffset(doc,s.end) || 0)*distance;return endM>startM?[{id:s.id,guideId:s.annotationTypeId || 'custom',label:(s.name || '').slice(0,80),startM,endM}]:[];});
 const markers=doc.markers.map(m=>({id:m.id,type:m.kind==='water'?'WATER':m.kind==='hazard'?'CAUTION':'REGROUP',label:(m.label || '').slice(0,80),distanceM:(routeAnchorOffset(doc,m.anchor) || 0)*distance}));
 return {points,waypoints:doc.waypoints.map(w=>point(w.coordinate)),rideType:currentRideType(doc),annotations:{version:2,guides,sections,markers,...(surfaceReport(doc)?{surface:surfaceReport(doc)}:{}),appearance:{color:style.color || '#2563eb',width:Math.max(3,Math.min(9,Math.round(style.width || 6))),directionIcon:direction?.enabled===false?'none':['arrow','chevron','triangle'].includes(direction?.icon || '')?direction!.icon:'arrow',pattern:style.dash?.length?'dashed':'solid',gradient:'none'}}};
}
export function savePayload(){
 const document=editor.document;const clone=new RouteEditor(document);const entries=document.variants || [];
 const variants=entries.length?entries.map(v=>{clone.execute({type:'variant.select',variantId:v.id},{history:'ignore'});const d=clone.document;return {id:v.id,name:v.name.slice(0,100),sourceVariantId:v.sourceVariantId,path:legacySnapshot(d)};}):[{id:'primary',name:document.name,path:legacySnapshot(document)}];
 for(const v of variants){if(v.path.points.length<2 || v.path.waypoints.length<2 || v.path.waypoints.length>50)throw new Error('Complete each route variant before saving.');}
 return {name:document.name.trim(),...variants[0].path,variants:{version:1,activeVariantId:document.activeVariantId || 'primary',variants,mapperDocument:document}};
}
export async function saveDocument(){
 const payload=savePayload();const body=JSON.stringify(payload);if(new TextEncoder().encode(body).length>1048576)throw new Error('This route exceeds the 1 MiB save limit.');
 const response=await fetch(routeID?`${library}/${routeID}`:library,{method:routeID?'PUT':'POST',headers:{'Content-Type':'application/json'},body});
 const result=await response.json();if(!response.ok)throw new Error(result.error || 'The route could not be saved.');
 try{localStorage.removeItem(draftKey());}catch{}routeID=result.route.ID;baseline=JSON.stringify(result.route);
 window.history.replaceState(null,'',result.editURL);await draftStore.save(editor.document).catch(()=>{});
 return result;
}
export function setRideType(value:string){rideType=value;const doc=editor.document;editor.execute({type:"route.extension.set",pluginId:"retki.routing",value:{...(doc.extensions?.["retki.routing"] || {}),[doc.activeVariantId || "primary"]:value}});}
