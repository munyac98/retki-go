import {faFlag,faFlagCheckered} from '@fortawesome/free-solid-svg-icons';
import assert from 'node:assert/strict';
import {coordinate, createRouteDocument} from '../web/mapper/upstream/packages/engine/src/index';
import {waypointGeoJson} from '../web/mapper/upstream/packages/map-gl/src/route-geo-json';
import {waypointIcons, waypointIconId} from '../web/mapper/upstream/packages/map-gl/src/waypoint-icons';
const route = {...createRouteDocument({id:'endpoint-flags'}), waypoints: [
 {id:'start',coordinate:coordinate(-79.9,43.2)},
 {id:'via',coordinate:coordinate(-79.91,43.21)},
 {id:'finish',coordinate:coordinate(-79.92,43.22)},
]};
const before = JSON.stringify(route);
const originalDocument = globalThis.document, originalPath = globalThis.Path2D;
const drawn: string[] = [];
const context = {clearRect(){},save(){},restore(){},translate(){},scale(){},fillStyle:'',
 fill(path:{data:string}){drawn.push(path.data);},getImageData(){return {width:64,height:64,data:new Uint8ClampedArray(64*64*4)};}};
globalThis.document = {createElement:()=>({getContext:()=>context})} as any;
globalThis.Path2D = class {constructor(readonly data:string){}} as any;
try {
 const icons = waypointIcons();
 assert.equal(new Set(icons.map(icon=>icon.id)).size,3);
 assert.ok(icons.every(icon=>icon.image.data.length===64*64*4));
 const paths = (icon:typeof faFlag) => typeof icon.icon[4] === 'string' ? [icon.icon[4]] : icon.icon[4];
 assert.deepEqual(drawn,[...paths(faFlag),...paths(faFlagCheckered),...paths(faFlagCheckered)],'Render original library paths without recreating their artwork');
} finally {globalThis.document=originalDocument;globalThis.Path2D=originalPath;}
const open = waypointGeoJson(route);
assert.deepEqual(open.features.map(feature=>feature.properties.icon),[waypointIconId('start'),'',waypointIconId('finish')]);
const reversed = waypointGeoJson({...route,waypoints:[...route.waypoints].reverse()});
assert.equal(reversed.features[0].id,'finish');
assert.equal(reversed.features[0].properties.icon,waypointIconId('start'),'Reversing moves the start flag to the new beginning');
const loop = waypointGeoJson({...route,closed:true});
assert.equal(loop.features[0].properties.icon,waypointIconId('loop'));
assert.equal(loop.features.filter(feature=>feature.properties.kind==='loop').length,1);
assert.equal(JSON.stringify(route),before,'Endpoint presentation never modifies saved waypoints');
assert.equal(waypointGeoJson(route,'finish',[-79.93,43.23]).features[2].geometry.coordinates[0],-79.93,'The finish flag follows dragging');
assert.equal(waypointGeoJson(route,undefined,undefined,{hideViaPoints:true}).features.length,2,'Public routes retain just the endpoint flags');
console.log('PASS: distinct start/finish and shared-loop flags, original Font Awesome artwork, waypoint dragging and public visibility.');
