import assert from 'node:assert/strict';
import {coordinate, createRouteDocument, RouteEditor, type RouteVariantPath} from '../web/mapper/upstream/packages/engine/src/index';
import {encodeRoutePayload} from '../web/mapper/route-payload';

const path = (count: number): RouteVariantPath => {
 const waypoints = Array.from({length:count}, (_, index) => ({id:`w${index}`, coordinate:coordinate(24 + index * .001,60)}));
 const segments = waypoints.slice(1).map((end, index) => ({id:`s${index}`, startWaypointId:waypoints[index].id, endWaypointId:end.id,
  geometry:{type:'LineString' as const, coordinates:[waypoints[index].coordinate,end.coordinate]}}));
 return {waypoints,segments,closed:false,geometryLocked:false,sections:[],markers:[]};
};
const editor = new RouteEditor({...createRouteDocument({id:'save-variants',name:'Long original'}), ...path(51)});
editor.execute({type:'variant.add',name:'Long original'});
editor.execute({type:'variant.add',name:'Short alternate',path:path(44)});
assert.equal(editor.document.waypoints.length,44);
const before = JSON.stringify(editor.document);
const payload = encodeRoutePayload(editor.document, () => 'road');
assert.equal(JSON.stringify(editor.document),before,'Validation must not mutate route edits');
assert.equal(payload.document.variants?.length,2);
assert.equal(payload.document.variants?.[0].waypointIds?.length,51,'Keep all original waypoints');
assert.equal(payload.document.variants?.[1].waypointIds?.length,44);
assert.ok(payload.document.variantNetwork?.segments.length);
const tooMany = {...createRouteDocument({id:'large',name:'Oversized route'}), ...path(601)};
assert.throws(() => encodeRoutePayload(tooMany, () => 'road'), /Oversized route.*601.*600/);
const incomplete = {...createRouteDocument({id:'empty',name:'Unfinished option'}), ...path(1)};
assert.throws(() => encodeRoutePayload(incomplete, () => 'road'), /Unfinished option.*at least two waypoints/);
console.log('PASS: a 44-waypoint alternate saves alongside a 51-waypoint original without changing either path; validation errors identify the route.');
