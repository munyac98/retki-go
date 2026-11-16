import assert from 'node:assert/strict';
import {coordinate, createRouteDocument, type RouteDocument, type RouteSpanFact} from '../web/mapper/upstream/packages/engine/src/index';
import {alternativeGeoJson} from '../web/mapper/upstream/packages/map-gl/src/route-geo-json';
import {surfaceOverlays,surfaceLegendEntries} from '../web/mapper/surface-overlays';

const a=coordinate(24,60),b=coordinate(24.1,60);
const route:RouteDocument={...createRouteDocument({id:'surface-test',name:'Mixed route'}),style:{color:'#285b4d',width:6},
 waypoints:[{id:'a',coordinate:a},{id:'b',coordinate:b}],segments:[{id:'leg',startWaypointId:'a',endWaypointId:'b',geometry:{type:'LineString',coordinates:[a,b]}}]};
const fact=(value:string,start:number,end:number):RouteSpanFact=>({id:value,kind:'span',category:'surface',value,start:{segmentId:'leg',offset:start},end:{segmentId:'leg',offset:end}});
const facts=[fact('paved',0,.25),fact('gravel',.25,.75),fact('unknown',.75,1)];
const before=JSON.stringify(route);
const overlays=surfaceOverlays(route,facts);
assert.equal(overlays.length,1,'Only known unpaved spans receive the pattern');
assert.ok(overlays[0].width < route.style.width!,'Surface accent must leave the route colour visible');
assert.equal(overlays[0].decoration,'dashed');
assert.equal(overlays[0].decorationColor,'#f5efe5');
assert.equal(overlays[0].color,'#997451');
assert.equal(overlays[0].placement,'above-route');
assert.equal(overlays[0].interactive,false);
assert.equal(alternativeGeoJson(overlays).features[0].properties.casingOpacity,0,'A surface accent must not add another white outline');
assert.ok(alternativeGeoJson([{...overlays[0],placement:'below-route'}]).features[0].properties.casingOpacity>0,'Normal route alternatives retain their outline');
assert.ok(Math.abs(overlays[0].geometry.coordinates[0].longitude-24.025)<1e-9);
assert.ok(Math.abs(overlays[0].geometry.coordinates.at(-1)!.longitude-24.075)<1e-9);
assert.equal(JSON.stringify(route),before,'Presentation must not modify route data');
assert.deepEqual(surfaceLegendEntries(facts),[{id:'surface:unpaved',label:'Unpaved',color:'#997451',decoration:'dashed',description:'Tiny gaps and short paved crossings may be joined visually. Surface totals use the original data.'}]);
const wide={...route,style:{...route.style,width:14}};
assert.ok(surfaceOverlays(wide,facts)[0].width <= 4,'Wide routes must not create oversized surface blocks');
const ribbon={...route,style:{...route.style,gradientMode:'ribbon' as const,gradientColors:Array(8).fill('#285b4d')}};
assert.ok(surfaceOverlays(ribbon,facts)[0].width <= 4,'Surface accents must preserve the ribbon colours');
console.log('PASS: narrow unpaved accents preserve route and ribbon colours, match the legend, and leave saved data unchanged.');

// Road crossings should not chop up a long trail into a fresh pattern each time.
const crossingFacts=[fact('gravel',0,.4),fact('paved',.4,.402),fact('dirt',.402,1)];
const evidence=JSON.stringify(crossingFacts);
const continuous=surfaceOverlays(route,crossingFacts);
assert.equal(continuous.length,1,'A short paved crossing between long trail stretches is joined visually');
assert.equal(continuous[0].geometry.coordinates[0].longitude,24);
assert.equal(continuous[0].geometry.coordinates.at(-1)!.longitude,24.1);
assert.equal(JSON.stringify(crossingFacts),evidence,'Display grouping must not rewrite mapped surfaces');
assert.equal(surfaceOverlays(route,[fact('gravel',0,.4),fact('dirt',.4,1)]).length,1,'Adjacent unpaved types share one continuous pattern');
assert.equal(surfaceOverlays(route,[fact('gravel',0,.4),fact('unknown',.4,.402),fact('dirt',.402,1)]).length,2,'Unknown gaps longer than 10 m must stay visible');
assert.equal(surfaceOverlays(route,[fact('gravel',0,.4),fact('dirt',.402,1)]).length,2,'Missing evidence longer than 10 m must stay visible');
assert.equal(surfaceOverlays(route,[fact('gravel',0,.4),fact('paved',.4,.42),fact('dirt',.42,1)]).length,2,'Long paved sections must remain visible');
assert.equal(surfaceOverlays(route,[fact('gravel',0,.001),fact('paved',.001,.003),fact('dirt',.003,1)]).length,2,'A small gravel patch must not turn into a continuous trail');
assert.equal(surfaceOverlays(route,[fact('paved',0,.4),fact('gravel',.4,1)]).length,1,'Paved route ends are never absorbed');
assert.ok(Math.abs(surfaceOverlays(route,[fact('paved',0,.4),fact('gravel',.4,1)])[0].geometry.coordinates[0].longitude-24.04)<1e-9);
const bent={...route,segments:[{...route.segments[0],geometry:{type:'LineString' as const,coordinates:[a,coordinate(24.05,60),coordinate(24.05,60.00005),b]}}]};
assert.deepEqual(surfaceOverlays(bent,[fact('gravel',0,.48),fact('paved',.48,.483),fact('gravel',.483,1)])[0].geometry,bent.segments[0].geometry,'A joined crossing follows the route geometry, never a straight shortcut');
console.log('PASS: short known paved crossings are smoothed between long trails; unknown, missing, long paved and short-trail gaps stay distinct.');
// Crossing boundaries often coincide with separate routed legs.
const middle=coordinate(24.05,60);
const multiple:RouteDocument={...route,waypoints:[{id:'a',coordinate:a},{id:'m',coordinate:middle},{id:'b',coordinate:b}],segments:[
 {id:'west',startWaypointId:'a',endWaypointId:'m',geometry:{type:'LineString',coordinates:[a,middle]}},
 {id:'east',startWaypointId:'m',endWaypointId:'b',geometry:{type:'LineString',coordinates:[middle,b]}},
]};
const west:RouteSpanFact={...fact('gravel',0,1),start:{segmentId:'west',offset:0},end:{segmentId:'west',offset:1}};
const crossing:RouteSpanFact={...fact('paved',0,.004),start:{segmentId:'east',offset:0},end:{segmentId:'east',offset:.004}};
const east:RouteSpanFact={...fact('gravel',.004,1),start:{segmentId:'east',offset:.004},end:{segmentId:'east',offset:1}};
const acrossLegs=surfaceOverlays(multiple,[east,west,crossing]);
assert.equal(acrossLegs.length,1,'Crossings spanning routed-leg boundaries and unordered facts are joined');
assert.deepEqual(acrossLegs[0].geometry.coordinates,[a,middle,b]);

// Short trail pieces were previously excluded by the 100 m flank minimum.
assert.equal(surfaceOverlays(route,[fact('gravel',0,.01),fact('paved',.01,.014),fact('gravel',.014,.024)]).length,1,'A 22 m crossing between 56 m trail pieces is joined');
assert.equal(surfaceOverlays(route,[fact('gravel',0,.4),fact('unknown',.4,.401),fact('gravel',.401,1)]).length,1,'A tiny tagging gap is joined visually');
assert.equal(surfaceOverlays(route,[fact('gravel',0,.4),fact('gravel',.401,1)]).length,1,'A tiny missing-data seam is joined visually');
assert.equal(surfaceOverlays(route,[fact('gravel',0,.4),fact('paved',.4,.407),fact('gravel',.407,1)]).length,1,'A known 39 m road crossing is joined between long trail sections');
assert.equal(surfaceOverlays(route,[fact('gravel',0,.4),fact('unknown',.4,.407),fact('gravel',.407,1)]).length,2,'A substantial unknown stretch remains visibly distinct');
console.log('PASS: tiny seams and short trail crossings join visually; substantial unknown/paved stretches and isolated patches remain distinct.');

const disconnected={...multiple,segments:[multiple.segments[0],{...multiple.segments[1],geometry:{type:'LineString' as const,coordinates:[coordinate(24.06,60),b]}}]};
const eastFull={...east,start:{segmentId:'east',offset:0}};
assert.equal(surfaceOverlays(disconnected,[west,eastFull]).length,2,'Real geometry breaks must not acquire a straight connecting overlay');
