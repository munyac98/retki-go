import assert from 'node:assert/strict';
import {coordinate, createRouteDocument, type RouteDocument, type RouteSpanFact} from '../web/mapper/upstream/packages/engine/src/index';
import {surfaceOverlays,surfaceLegendEntries} from '../web/mapper/surface-overlays';

const a=coordinate(24,60),b=coordinate(24.1,60);
const route:RouteDocument={...createRouteDocument({id:'surface-test',name:'Mixed route'}),style:{color:'#285b4d',width:6},
 waypoints:[{id:'a',coordinate:a},{id:'b',coordinate:b}],segments:[{id:'leg',startWaypointId:'a',endWaypointId:'b',geometry:{type:'LineString',coordinates:[a,b]}}]};
const fact=(value:string,start:number,end:number):RouteSpanFact=>({id:value,kind:'span',category:'surface',value,start:{segmentId:'leg',offset:start},end:{segmentId:'leg',offset:end}});
const facts=[fact('paved',0,.25),fact('gravel',.25,.75),fact('unknown',.75,1)];
const before=JSON.stringify(route);
const overlays=surfaceOverlays(route,facts);
assert.equal(overlays.length,1,'Only known unpaved spans receive the pattern');
assert.equal(overlays[0].width,8,'Pattern is wider than the six-pixel route');
assert.equal(overlays[0].decoration,'dashed');
assert.equal(overlays[0].decorationColor,'#fff0c2');
assert.equal(overlays[0].color,'#b45309');
assert.equal(overlays[0].placement,'above-route');
assert.equal(overlays[0].interactive,false);
assert.ok(Math.abs(overlays[0].geometry.coordinates[0].longitude-24.025)<1e-9);
assert.ok(Math.abs(overlays[0].geometry.coordinates.at(-1)!.longitude-24.075)<1e-9);
assert.equal(JSON.stringify(route),before,'Presentation must not modify route data');
assert.deepEqual(surfaceLegendEntries(facts),[{id:'surface:unpaved',label:'Unpaved',color:'#b45309',decoration:'dashed'}]);
const wide={...route,style:{...route.style,width:14}};
assert.equal(surfaceOverlays(wide,facts)[0].width,16);
const ribbon={...route,style:{...route.style,gradientMode:'ribbon' as const,gradientColors:Array(8).fill('#285b4d')}};
assert.equal(surfaceOverlays(ribbon,facts)[0].width,22,'Wide colour ribbons must not hide the surface overlay');
console.log('PASS: unpaved patterns follow exact known spans, remain legible on wide routes and ribbons, and match the legend without modifying saved data.');
