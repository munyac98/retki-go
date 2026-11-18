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
const icons = waypointIcons();
assert.equal(new Set(icons.map(icon=>icon.id)).size,3);
assert.ok(icons.every(icon=>icon.image.data.length===64*64*4));
const alpha = (index:number,x:number,y:number)=>icons[index].image.data[(y*64+x)*4+3];
assert.equal(alpha(0,30,20),255,'Start uses a solid flag');
assert.equal(alpha(1,24,20),255,'Finish has light chequered squares');
assert.equal(alpha(1,30,20),0,'Finish has alternating dark chequered squares');
assert.notDeepEqual(icons[2].image.data,icons[0].image.data,'Shared start/finish has its own paired flags');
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
console.log('PASS: distinct start/finish and paired-loop flags, chequered artwork, waypoint dragging and public visibility.');
