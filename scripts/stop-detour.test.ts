import assert from 'node:assert/strict';
import {coordinate,createRouteDocument,RouteEditor,RoutePlanner,type RoutingProvider} from '../web/mapper/upstream/packages/engine/src/index';
const pause=()=>new Promise(resolve=>setTimeout(resolve,10));
function fixture(){
 const editor=new RouteEditor(createRouteDocument({id:'detour-test'}));
 editor.execute({type:'waypoint.add',coordinate:coordinate(24,60)},{history:'ignore'});
 editor.execute({type:'waypoint.add',coordinate:coordinate(24.1,60.1)},{history:'ignore'});
 const [start,end]=editor.document.waypoints;
 editor.execute({type:'segments.replace',segments:[{id:'ab',startWaypointId:start.id,endWaypointId:end.id,geometry:{type:'LineString',coordinates:[start.coordinate,end.coordinate]}}]},{history:'ignore'});
 return editor;
}
const at=coordinate(24.04,60.04);
const routeResult=(request:any)=>{
 const leg={geometry:{type:'LineString' as const,coordinates:request.waypoints},distanceMeters:100};
 return {routes:[{...leg,legs:[leg]}]};
};
// A failed leg must not edit the route/history or report a global planner error.
{
 const editor=fixture(),before=editor.document;let siblingSignal:AbortSignal|undefined;
 const provider:RoutingProvider={id:'test',capabilities:{},async route(request,context){
  if(request.waypoints[0]===at)throw new Error('No cycling connection');
  siblingSignal=context?.signal;return routeResult(request);
 }};
 const planner=new RoutePlanner(editor,provider,{debounceMs:0});await pause();
 const state=planner.state;
 await assert.rejects(planner.prepareWaypointInsertion('ab',at,new AbortController().signal),/No cycling connection/);
 assert.equal(editor.document,before);assert.equal(editor.canUndo,false);assert.equal(planner.state,state);assert.equal(siblingSignal?.aborted,true);
 planner.destroy();
}
// Successful preparation is read-only and both legs are reused by the normal
// insertion. Undo/redo must retain the original and the fully routed detour.
{
 const editor=fixture(),before=editor.document;let calls=0;
 const provider:RoutingProvider={id:'test',capabilities:{},async route(request){calls++;return routeResult(request);}};
 const planner=new RoutePlanner(editor,provider,{debounceMs:0});await pause();
 await planner.prepareWaypointInsertion('ab',at,new AbortController().signal);
 assert.equal(editor.document,before);assert.equal(editor.canUndo,false);assert.equal(calls,2);
 editor.execute({type:'waypoint.insert',segmentId:'ab',coordinate:at,name:'Café'});await pause();
 assert.equal(planner.state.status,'success');assert.equal(calls,2,'Commit must reuse both prepared legs');
 const after=editor.document;assert.equal(after.waypoints.length,3);
 editor.undo();assert.deepEqual(editor.document,before);
 editor.redo();assert.deepEqual(editor.document,after);
 planner.destroy();
}
// Editing while checking cannot add an out-of-date detour, even if the provider
// ignores cancellation. Canceled/unmounted requests also leave no edits behind.
for(const canceled of [false,true]){
 const editor=fixture();let resolve!:()=>void;
 const waiting=new Promise<void>(done=>{resolve=done;});
 const provider:RoutingProvider={id:'test',capabilities:{},async route(request){await waiting;return routeResult(request);}};
 const planner=new RoutePlanner(editor,provider,{debounceMs:0});await pause();
 const controller=new AbortController();
 const pending=planner.prepareWaypointInsertion('ab',at,controller.signal);
 if(canceled)controller.abort();else editor.execute({type:'route.rename',name:'Changed'});
 const before=editor.document;resolve();
 await assert.rejects(pending,canceled?undefined:/route changed/);
 assert.equal(editor.document,before);assert.equal(editor.document.waypoints.length,2);
 planner.destroy();
}
console.log('PASS: detours preflight both legs without edits/errors, cancel siblings, reject stale/canceled results, reuse requests and preserve undo/redo.');
