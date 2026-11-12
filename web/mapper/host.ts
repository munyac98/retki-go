import {RouteEditor,type RouteDocument} from '@the-mapper/engine';
import {circuitLaps,circuitSections} from './circuit';
import {documentFromSavedRoute,type SavedRoute} from './route-document';
import {encodeRoutePayload} from './route-payload';
import {createRouteProviders} from './route-providers';
import {RouteSession} from './route-session';
export {flattened} from './route-document';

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
let editRevision=0;
export const getEditRevision=()=>editRevision;
editor.subscribe((_document,change)=>{
 const commands=change.type==='command'?[change.command]:change.type==='commands'?change.commands:[];
 if(commands.length&&commands.every(c=>c.type==='route.extension.set'&&c.pluginId==='retki.surfaces'))return;
 editRevision++;
});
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


export const session=new RouteSession({editor,api:routesAPI,initial,encode:document=>encodeRoutePayload(document,currentRideType)});
export const draftStore=session.draftStore;
export const staleDraftPending=()=>session.recoveryIsStale;
export const recoverableNewDraft=()=>session.recovery;
export const resolveNewRouteDraft=(restore:boolean)=>session.resolveRecovery(restore);
export const saveDocument=(asCopy=false)=>session.save(asCopy);
export const publishRoute=(published:boolean)=>session.publish(published);
window.addEventListener('pagehide',()=>{void draftStore.save(editor.document).catch(()=>{});});
let leavingToSignIn=false;
/** Keeps the draft in this browser, then signs in and returns here to restore it. */
export async function signInToSave(){leavingToSignIn=true;await draftStore.save(editor.document).catch(()=>{});location.assign(signInURL());}
window.addEventListener('beforeunload',event=>{if(session.dirty&&!leavingToSignIn){event.preventDefault();event.returnValue='';}});
export const {geocoder,createRoutingProvider,createEnrichmentProvider}=createRouteProviders({
 editor,mapboxToken:root.dataset.mapboxToken||'',geocodingPermanent:root.dataset.geocodingPermanent==='true',snapUrl:root.dataset.snapUrl!,
 library:routesAPI,surfaceAnalysisAvailable,currentRideType,
});
export function setRideType(value:string){rideType=value;const doc=editor.document;editor.execute({type:'route.extension.set',pluginId:'retki.routing',value:{...(doc.extensions?.['retki.routing']||{}),[doc.activeVariantId||'primary']:value}});}
