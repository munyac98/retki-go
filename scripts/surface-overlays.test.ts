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
assert.ok(overlays[0].width >= route.style.width!,'Unpaved must remain as legible as the main route at overview zooms');
assert.equal(overlays[0].decoration,'dotted');
assert.equal(overlays[0].decorationColor,'#fff6df');
assert.equal(overlays[0].color,'#9a6700');
assert.equal(overlays[0].placement,'above-route');
assert.equal(overlays[0].interactive,false);
assert.equal(alternativeGeoJson(overlays).features[0].properties.casingOpacity,0,'A surface accent must not add another white outline');
assert.equal(alternativeGeoJson([{...overlays[0],placement:'below-route'}]).features[0].properties.casingOpacity,0,'Alternatives do not get a forced white outline');
assert.ok(alternativeGeoJson([{...overlays[0],placement:'below-route',style:{casingColor:'#ffffff'}}]).features[0].properties.casingOpacity>0,'Explicitly saved outlines remain supported');
assert.ok(Math.abs(overlays[0].geometry.coordinates[0].longitude-24.025)<1e-9);
assert.ok(Math.abs(overlays[0].geometry.coordinates.at(-1)!.longitude-24.075)<1e-9);
assert.equal(JSON.stringify(route),before,'Presentation must not modify route data');
assert.deepEqual(surfaceLegendEntries(facts),[{id:'surface:unpaved',label:'Unpaved',color:'#9a6700',decoration:'dotted',description:'Known unpaved surfaces. The route color does not imply pavement; missing surface tags remain unknown. Short gaps may be joined visually without changing surface totals.'}]);
const wide={...route,style:{...route.style,width:14}};
assert.ok(surfaceOverlays(wide,facts)[0].width === wide.style.width,'Unpaved follows the route width');
const ribbon={...route,style:{...route.style,gradientMode:'ribbon' as const,gradientColors:Array(8).fill('#285b4d')}};
assert.ok(surfaceOverlays(ribbon,facts)[0].width < 20,'Wide ribbons retain their outer colour stripes');
console.log('PASS: unpaved strokes stay visible at overview zooms, match the legend, and leave saved data unchanged.');

// Road crossings should not chop up a long trail into a fresh pattern each time.
const crossingFacts=[fact('gravel',0,.4),fact('paved',.4,.402),fact('dirt',.402,1)];
const evidence=JSON.stringify(crossingFacts);
const continuous=surfaceOverlays(route,crossingFacts);
assert.equal(continuous.length,1,'A short paved crossing between long trail stretches is joined visually');
assert.equal(continuous[0].geometry.coordinates[0].longitude,24);
assert.equal(continuous[0].geometry.coordinates.at(-1)!.longitude,24.1);
assert.equal(JSON.stringify(crossingFacts),evidence,'Display grouping must not rewrite mapped surfaces');
assert.equal(surfaceOverlays(route,[fact('gravel',0,.4),fact('dirt',.4,1)]).length,1,'Adjacent unpaved types share one continuous pattern');
assert.equal(surfaceOverlays(route,[fact('gravel',0,.4),fact('unknown',.4,.44),fact('dirt',.44,1)]).length,2,'Unknown gaps longer than 200 m must stay visible');
assert.equal(surfaceOverlays(route,[fact('gravel',0,.4),fact('dirt',.44,1)]).length,2,'Missing evidence longer than 200 m must stay visible');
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
assert.equal(surfaceOverlays(route,[fact('gravel',0,.4),fact('unknown',.4,.44),fact('gravel',.44,1)]).length,2,'A substantial unknown stretch remains visibly distinct');
console.log('PASS: tiny seams and short trail crossings join visually; substantial unknown/paved stretches and isolated patches remain distinct.');

const disconnected={...multiple,segments:[multiple.segments[0],{...multiple.segments[1],geometry:{type:'LineString' as const,coordinates:[coordinate(24.06,60),b]}}]};
const eastFull={...east,start:{segmentId:'east',offset:0}};
assert.equal(surfaceOverlays(disconnected,[west,eastFull]).length,2,'Real geometry breaks must not acquire a straight connecting overlay');

// The actual Cannonball trail contains 297/845/369 m trail stretches with
// 169/89 m unknown spans between them. They should read as one trail on the map.
const metersPerOffset=5559.75;
const at=(meters:number)=>meters/metersPerOffset;
const importedTrail=[fact('compacted',at(0),at(297)),fact('unknown',at(297),at(466)),fact('compacted',at(466),at(1311)),fact('unknown',at(1311),at(1400)),fact('compacted',at(1400),at(1769))];
const importedBefore=JSON.stringify(importedTrail);
assert.equal(surfaceOverlays(route,importedTrail).length,1,'Short unmapped gaps on the imported trail must not fragment its display');
assert.equal(JSON.stringify(importedTrail),importedBefore,'Unknown metadata remains unknown in saved evidence');
assert.equal(surfaceOverlays(route,[fact('gravel',at(0),at(80)),fact('unknown',at(80),at(249)),fact('gravel',at(249),at(1094))]).length,2,'A 169 m gap cannot absorb an isolated 80 m patch');
assert.equal(surfaceOverlays(route,[fact('gravel',0,.4),fact('unknown',.4,.405),fact('paved',.405,.42),fact('gravel',.42,1)]).length,2,'Mixed unknown gaps must not conceal a known road longer than 50 m');
