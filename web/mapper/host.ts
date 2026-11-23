import {RouteEditor,routeAnchorOffset,type RouteDocument} from '@the-mapper/engine';
import {circuitLaps,circuitSections,type CircuitSection} from './circuit';
import {repairCircuits,restorableCircuits} from './circuit-repair';
import {documentFromSavedRoute,type SavedRoute} from './route-document';
import {encodeRoutePayload} from './route-payload';
import {createRouteProviders} from './route-providers';
import {RouteSession} from './route-session';
export {flattened} from './route-document';

import {readFeatureFlags} from './feature-flags';
export const featureFlags=readFeatureFlags(document);

export const root=document.getElementById('route-builder')!;
export const surfaceAnalysisAvailable=root.dataset.surfaceAnalysisEnabled==='true';
export const signedIn=root.dataset.signedIn==='true';
export const routesURL=root.dataset.routesUrl||'/routes';
const routesAPI=root.dataset.routesApi||'/api/routes';
/** Sign-in link that returns to this page; the local draft is restored there. */
export const signInURL=()=>`${root.dataset.loginUrl||'/login'}?next=${encodeURIComponent(location.pathname)}`;
export const initial:(SavedRoute & {ID:string;Revision:number})|null=JSON.parse(document.getElementById('route-initial')?.textContent||'null');
let rideType=initial?.RideType||'road';
export const editor=new RouteEditor(documentFromSavedRoute(initial));
export function currentRideType(doc:RouteDocument=editor.document):string {
 const profiles=doc.extensions?.['retki.routing'] as any;let active=doc.activeVariantId;
 for(let i=0;active && i<12;i++){if(['road','gravel','mountain_bike'].includes(profiles?.[active]))return profiles[active];active=doc.variants?.find(v=>v.id===active)?.sourceVariantId;}
 return ['road','gravel','mountain_bike'].includes(profiles?.primary)?profiles.primary:rideType;
}
if(!editor.document.extensions?.['retki.routing'])editor.execute({type:'route.extension.set',pluginId:'retki.routing',value:{primary:rideType}},{history:'ignore'});
editor.subscribe((doc,change)=>{
 const commands=change.type==='command'?[change.command]:change.type==='commands'?change.commands:[];
 const imported=commands.some(command=>command.type==='variant.add' && !!command.path);
 const added=commands.some(command=>command.type==='variant.add'||command.type==='variant.branch.add');
 const live=new Set(['primary',...(doc.variants||[]).map(v=>v.id)]);
 const retained=(plugin:string)=>Object.fromEntries(Object.entries(doc.extensions?.[plugin]||{}).filter(([id])=>live.has(id)));
 if(added)editor.execute({type:'route.extension.set',pluginId:'retki.circuit',value:{...retained('retki.circuit'),[doc.activeVariantId || 'primary']:imported?1:circuitLaps(doc)}},{history:'ignore'});
 if(added)editor.execute({type:'route.extension.set',pluginId:'retki.circuitSections',value:{...retained('retki.circuitSections'),[doc.activeVariantId || 'primary']:imported?[]:circuitSections(doc)}},{history:'ignore'});
 if(!doc.extensions?.['retki.routing'] || added)editor.execute({type:'route.extension.set',pluginId:'retki.routing',value:{...(doc.extensions?.['retki.routing'] || {primary:rideType}),[doc.activeVariantId || 'primary']:currentRideType(doc)}},{history:'ignore'});
});


// Circuits follow route edits: broken ends re-attach to the same places, loops
// that no longer exist are removed (and restored if the edit is undone), so a
// circuit never silently blocks saving.
type CircuitNotice=Readonly<{removed:readonly string[]}>;
const circuitNoticeListeners=new Set<(notice:CircuitNotice)=>void>();
export const onCircuitNotice=(listener:(notice:CircuitNotice)=>void)=>{circuitNoticeListeners.add(listener);return ()=>{circuitNoticeListeners.delete(listener);};};
let circuitBase=editor.document,repairingCircuits=false,removedCircuits:CircuitSection[]=[];
editor.subscribe(doc=>{
 if(repairingCircuits)return;
 const previous=circuitBase;circuitBase=doc;
 if(previous.segments===doc.segments&&!removedCircuits.length)return;
 const sameVariant=(previous.activeVariantId??'')===(doc.activeVariantId??'');
 const repair=sameVariant?repairCircuits(previous,doc):{sections:circuitSections(doc),removed:[],changed:false};
 const restored=restorableCircuits(doc,removedCircuits);
 if(!repair.changed&&!restored.length)return;
 removedCircuits=[...removedCircuits.filter(section=>!restored.includes(section)),...repair.removed].slice(-20);
 const sections=[...repair.sections,...restored].sort((a,b)=>(routeAnchorOffset(doc,a.start)??0)-(routeAnchorOffset(doc,b.start)??0));
 repairingCircuits=true;
 try{editor.execute({type:'route.extension.set',pluginId:'retki.circuitSections',value:{...(doc.extensions?.['retki.circuitSections']||{}),[doc.activeVariantId||'primary']:sections}},{history:'ignore'});}
 finally{repairingCircuits=false;circuitBase=editor.document;}
 if(repair.removed.length)circuitNoticeListeners.forEach(listener=>listener({removed:repair.removed.map((section,index)=>section.name||`Circuit ${index+1}`)}));
});

export const session=new RouteSession({editor,api:routesAPI,initial,encode:document=>encodeRoutePayload(document,currentRideType)});
export const draftStore=session.draftStore;
export const staleDraftPending=()=>session.recoveryIsStale;
export const recoverableNewDraft=()=>session.recovery;
export const resolveNewRouteDraft=(restore:boolean)=>session.resolveRecovery(restore);
export const saveDocument=(asCopy=false)=>session.save(asCopy);
export const publishRoute=(published:boolean)=>session.publish(published);
/** Fields that hold edits until blur (route name) flush them here before the page is left. */
const pendingEditFlushes=new Set<()=>void>();
export function onLeaveFlush(flush:()=>void){pendingEditFlushes.add(flush);return()=>{pendingEditFlushes.delete(flush);};}
const flushPendingEdits=()=>pendingEditFlushes.forEach(flush=>flush());
window.addEventListener('pagehide',()=>{flushPendingEdits();void draftStore.save(editor.document).catch(()=>{});});
let intentionalNavigation=false;
export function startNewRoute(){
 session.discardForNewRoute();
 intentionalNavigation=true;
 location.assign("/");
}
/** Keeps the draft in this browser, then signs in and returns here to restore it. */
export async function signInToSave(){flushPendingEdits();intentionalNavigation=true;await draftStore.save(editor.document).catch(()=>{});location.assign(signInURL());}
window.addEventListener('beforeunload',event=>{flushPendingEdits();if(session.dirty&&!intentionalNavigation){event.preventDefault();event.returnValue='';}});
export const {geocoder,createRoutingProvider,createEnrichmentProvider}=createRouteProviders({
 editor,mapboxToken:root.dataset.mapboxToken||'',geocodingPermanent:root.dataset.geocodingPermanent==='true',snapUrl:root.dataset.snapUrl!,
 library:routesAPI,surfaceAnalysisAvailable,currentRideType,
});
export function setRideType(value:string){rideType=value;const doc=editor.document;editor.execute({type:'route.extension.set',pluginId:'retki.routing',value:{...(doc.extensions?.['retki.routing']||{}),[doc.activeVariantId||'primary']:value}});}
