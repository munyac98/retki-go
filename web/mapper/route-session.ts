import type { RouteDocument, RouteDocumentStore, RouteEditor, RouteSegment } from '@the-mapper/engine';

export type SavedRouteIdentity = Readonly<{ID:string;Revision:number;PublicURL?:string}>;
export type RoutePublication = Readonly<{published:boolean;publicURL:string}>;
export type RouteSaveResult = Readonly<{
 route: SavedRouteIdentity;
 editURL: string;
 changedDuringSave: boolean;
 savedDocument: RouteDocument;
}>;
const baselineFor=(identity:SavedRouteIdentity|null)=>JSON.stringify(identity?{ID:identity.ID,Revision:identity.Revision}:null);
type Draft = {baseline:string;document:RouteDocument;creationKey?:string;writer?:string};
type SessionOptions = Readonly<{
 editor:RouteEditor;
 api:string;
 initial:SavedRouteIdentity|null;
 encode(document:RouteDocument):object;
}>;

/** Owns persistence identity; the editor owns the current document and history. */
export class RouteSession {
 readonly draftStore:RouteDocumentStore;
 private readonly editor:RouteEditor;
 private readonly library:string;
 private readonly encode:SessionOptions['encode'];
 private readonly writer=crypto.randomUUID();
 private readonly draftPrefix:string;
 private readonly savedElevations=new Map<string,readonly number[]>();
 private identity:SavedRouteIdentity|null;
 private baseline:string;
 private savedDocument:RouteDocument;
 private savedJSON:string;
 private creationKey:string=crypto.randomUUID();
 private creationConflict=false;
 private staleRestored=false;
 private pendingDraft:Draft|undefined;
 private pendingKind:'new'|'stale'|undefined;
 private hasWrittenNewDraft=false;
 private discarding=false;
 private inFlight:Promise<RouteSaveResult>|undefined;
 publication:RoutePublication;

 constructor({editor,api,initial,encode}:SessionOptions){
  this.editor=editor;
  this.library=api;
  // Drafts are per route (or "new"), so an anonymous draft survives signing in.
  this.draftPrefix=`retki.mapper-draft.`;
  this.publication={published:!!initial?.PublicURL,publicURL:initial?.PublicURL||''};
  this.identity=initial;
  this.baseline=baselineFor(initial);
  this.savedDocument=editor.document;
  this.savedJSON=JSON.stringify(editor.document);
  this.encode=encode;
  for(const segments of this.segmentLists(editor.document))for(const segment of segments){
   if(segment.elevations?.length===segment.geometry.coordinates.length&&segment.elevations.every(Number.isFinite)){
    this.savedElevations.set(JSON.stringify(segment.geometry.coordinates),segment.elevations);
   }
  }
  const draft=this.readStoredDraft();
  if(draft){
   if(initial&&draft.baseline!==this.baseline){this.pendingDraft=draft;this.pendingKind='stale';}
   else if(!initial&&draft.baseline===this.baseline&&(draft.document.waypoints.length||draft.document.segments.length)){
    this.pendingDraft=draft;this.pendingKind='new';
   }
  }
  this.draftStore={
   load:async()=>this.identity&&!this.pendingDraft?this.restoreDraft():undefined,
   save:async document=>this.persistDraft(document),
   remove:async()=>this.clearOwnedDraft(this.editor.document),
  };
 }
 get routeID(){return this.identity?.ID;}
 get recovery(){return this.pendingDraft?.document;}
 get recoveryIsStale(){return this.pendingKind==='stale';}
 get dirty(){return this.editor.document!==this.savedDocument&&JSON.stringify(this.editor.document)!==this.savedJSON;}

 discardForNewRoute():void {
  if(this.inFlight)throw new Error('Wait for the route to finish saving before starting another.');
  this.clearOwnedDraft(this.editor.document);
  this.discarding=true;
 }

 resolveRecovery(restore:boolean):void {
  const draft=this.pendingDraft;
  if(!draft)return;
  if(restore){
   if(this.pendingKind==='stale'){
    const older=JSON.parse(draft.baseline) as SavedRouteIdentity|null;
    if(older?.ID!==this.identity?.ID)throw new Error('This draft does not match the route.');
    this.baseline=draft.baseline;
    this.identity=older;
    this.staleRestored=true;
   }
   // Replace only after validation succeeds; a failed recovery remains available.
   this.editor.replaceDocument(this.restoreElevations(draft.document));
   if(draft.creationKey)this.creationKey=draft.creationKey;
   this.hasWrittenNewDraft=!this.identity;
  }else{
   try{localStorage.removeItem(this.draftKey());}catch{/* Recovery choices also work without local storage. */}
   this.hasWrittenNewDraft=false;
  }
  this.pendingDraft=undefined;
  this.pendingKind=undefined;
 }

 save(asCopy=false):Promise<RouteSaveResult> {
  if(this.inFlight)return this.inFlight;
  if(this.staleRestored&&!asCopy)return Promise.reject(Object.assign(new Error('Save this older draft as a new route to keep both versions.'),{status:409}));
  if(asCopy&&this.creationConflict){this.creationKey=crypto.randomUUID();this.creationConflict=false;}
  this.inFlight=this.saveSnapshot(asCopy).finally(()=>{this.inFlight=undefined;});
  return this.inFlight;
 }

 private async saveSnapshot(asCopy:boolean):Promise<RouteSaveResult>{
  const document=this.editor.document;
  const payload={revision:this.identity?.Revision||0,creationKey:this.creationKey,...this.encode(document)};
  const body=JSON.stringify(payload);
  if(new TextEncoder().encode(body).length>1048576)throw new Error('This route exceeds the 1 MiB save limit.');
  const updating=!!this.identity&&!asCopy;
  const response=await fetch(updating?`${this.library}/${this.identity!.ID}`:this.library,{
   method:updating?'PUT':'POST',headers:{'Content-Type':'application/json'},body,
  });
  let result:{route?:SavedRouteIdentity;editURL?:string;error?:string};
  try{result=await response.json();}catch{throw new Error('The route could not be saved. Your edits are still here.');}
  if(!response.ok){
   if(response.status===409&&!updating)this.creationConflict=true;
   throw Object.assign(new Error(result.error||'The route could not be saved.'),{status:response.status});
  }
  if(!result.route?.ID||!Number.isInteger(result.route.Revision)||!result.editURL?.startsWith('/routes/'))throw new Error('The save response was incomplete. Retry to confirm your route was saved.');
  try{this.clearOwnedDraft(document);}catch{/* A successful server save must not fail because local storage is unavailable. */}
  this.identity=result.route;
  this.publication={published:!!result.route.PublicURL,publicURL:result.route.PublicURL||''};
  this.baseline=baselineFor(result.route);
  this.savedDocument=document;
  this.savedJSON=JSON.stringify(document);
  this.creationKey=crypto.randomUUID();
  this.creationConflict=false;
  this.staleRestored=false;
  try{localStorage.setItem('retki:route-library-updated',String(Date.now()));}catch{}
  window.history.replaceState(null,'',result.editURL);
  await this.draftStore.save(this.editor.document).catch(()=>{});
  return {route:result.route,editURL:result.editURL,savedDocument:document,changedDuringSave:this.editor.document!==document};
 }

 /** Toggles the public page of the saved route; the slug is kept across unpublish. */
 async publish(published:boolean):Promise<RoutePublication>{
  if(!this.identity)throw new Error('Save the route before publishing it.');
  const response=await fetch(`${this.library}/${this.identity.ID}/publish`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({published})});
  let result:{published?:boolean;publicURL?:string;error?:string};
  try{result=await response.json();}catch{throw new Error('The public page could not be updated. Try again.');}
  if(!response.ok||typeof result.published!=='boolean')throw Object.assign(new Error(result.error||'The public page could not be updated. Try again.'),{status:response.status});
  this.publication={published:result.published,publicURL:result.publicURL||''};
  return this.publication;
 }

 private draftKey(){return this.draftPrefix+(this.identity?.ID||'new');}
 private readStoredDraft():Draft|undefined {
  try{
   const value=JSON.parse(localStorage.getItem(this.draftKey())||'null');
   const document=value?.document;
   if(typeof value?.baseline!=='string'||document?.schemaVersion!==1||typeof document.name!=='string')return;
   if(!['waypoints','segments','sections','annotationTypes','markers'].every(key=>Array.isArray(document[key])))return;
   // Older drafts stored the entire saved route as the baseline. Only its
   // server identity/revision matters, and avoids duplicating all geometry.
   const identity=JSON.parse(value.baseline);
   if(identity!==null&&(typeof identity?.ID!=='string'||!Number.isInteger(identity?.Revision)))return;
   value.baseline=baselineFor(identity);
   return value as Draft;
  }catch{return undefined;}
 }
 private clearOwnedDraft(document?:RouteDocument){
  const draft=this.readStoredDraft();
  if(draft?.writer===this.writer||(document&&JSON.stringify(draft?.document)===JSON.stringify(document)))localStorage.removeItem(this.draftKey());
 }
 private restoreDraft(){
  const draft=this.readStoredDraft();
  return draft?.baseline===this.baseline?this.restoreElevations(draft.document):undefined;
 }
 private persistDraft(document:RouteDocument){
  if(this.pendingDraft||this.discarding)return;
  if(!this.identity&&!document.waypoints.length&&!document.segments.length){
   if(this.hasWrittenNewDraft){this.clearOwnedDraft();this.hasWrittenNewDraft=false;}
   return;
  }
  if(this.identity&&JSON.stringify(document)===this.savedJSON){this.clearOwnedDraft(document);return;}
  localStorage.setItem(this.draftKey(),JSON.stringify({baseline:this.baseline,creationKey:this.creationKey,writer:this.writer,document}));
  if(!this.identity)this.hasWrittenNewDraft=true;
 }
 private segmentLists(document:RouteDocument):readonly (readonly RouteSegment[])[]{
  return [document.segments,document.variantNetwork?.segments||[],...(document.variants||[]).map(variant=>variant.path?.segments||[])];
 }
 private restoreElevations(document:RouteDocument):RouteDocument{
  // A saved height sample is reusable only on exactly the same coordinates.
  for(const segments of this.segmentLists(document))for(const segment of segments){
   if(segment.elevations?.length===segment.geometry.coordinates.length&&segment.elevations.every(Number.isFinite))continue;
   const saved=this.savedElevations.get(JSON.stringify(segment.geometry.coordinates));
   if(saved)(segment as {elevations?:readonly number[]}).elevations=[...saved];
  }
  return document;
 }
}
