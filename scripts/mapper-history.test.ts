import './stop-popup.test';
import './profile-zoom.test';
import {analyzeElevation} from '../web/mapper/visuals/elevation-analysis';
import {publicRouteDocument} from '../web/mapper/public-route-style';
import assert from 'node:assert/strict';
import {coordinate, createRouteDocument, RouteEditor} from '../web/mapper/upstream/packages/engine/src/index';

const editor = new RouteEditor(createRouteDocument({id: 'history-test', name: 'Loop'}));
editor.execute({type: 'waypoint.add', coordinate: coordinate(24, 60)}, {history: 'ignore'});
editor.execute({type: 'waypoint.add', coordinate: coordinate(24.1, 60.1)}, {history: 'ignore'});
const [start, end] = editor.document.waypoints;
editor.execute({type: 'segments.replace', segments: [{id: 'leg', startWaypointId: start.id, endWaypointId: end.id, geometry: {type: 'LineString', coordinates: [start.coordinate, end.coordinate]}}]}, {history: 'ignore'});
const original = editor.document;
function addPlace(name: string, longitude: number) {
 editor.execute({type: 'waypoint.insert', segmentId: editor.document.segments[0].id, coordinate: coordinate(longitude, 60.04), name});
 // Routing/terrain enrichment replaces segments without adding history entries.
 editor.execute({type: 'segments.replace', segments: editor.document.segments.map(segment => ({...segment, elevations: segment.geometry.coordinates.map(() => 42)}))}, {history: 'ignore'});
}
addPlace('First café', 24.03);
const afterFirst = editor.document;
addPlace('Second café', 24.02);
const afterSecond = editor.document;
assert.equal(editor.document.waypoints.length, 4);
editor.undo();
assert.deepEqual(editor.document, afterFirst);
assert.equal(editor.canUndo, true, 'Undo must remain available after removing the latest café');
editor.undo();
assert.deepEqual(editor.document, original);
editor.redo();
assert.deepEqual(editor.document, afterFirst);
editor.redo();
assert.deepEqual(editor.document, afterSecond);
console.log('PASS: multiple café additions undo and redo independently after routing enrichment.');

// Public presentation must not change the saved route or re-enable hidden arrows.

const saved = {...original, style: {...original.style, direction: {enabled: false, icon: 'bold', size: 2}}};
const display = publicRouteDocument(saved);
assert.equal(display.geometryLocked, true);
assert.equal(display.style.direction?.enabled, false);
assert.equal(display.style.direction?.icon, 'chevron');
assert.equal(saved.style.direction.size, 2);
assert.equal(saved.style.direction.icon, 'bold');
console.log('PASS: public arrow styling preserves saved data and hidden-arrow preference.');

// Climb filtering uses average grade, not a short steep point within a gentle hill.
const hill = (grade: number) => Array.from({length: 17}, (_, i) => ({lng: i * 100 / 111195, lat: 0, elevation: 100 + i * grade}));
assert.equal(analyzeElevation(hill(4.9))?.climbs.length, 0);
assert.equal(analyzeElevation(hill(5.1))?.climbs.length, 1);
assert.equal(analyzeElevation(hill(-4))?.descents.length, 0);
assert.equal(analyzeElevation(hill(-5.9))?.descents.length, 0);
assert.equal(analyzeElevation(hill(-6.1))?.descents.length, 1);
assert.equal(analyzeElevation(hill(-7))?.descents.length, 1);
console.log('PASS: climbs require 5% average grade; descents require 6% average grade.');

// Short steep drops warn independently of the 1 km descent filter or surfaces.
const drop = (length: number, grade: number, spacing=10) => Array.from({length: Math.ceil(length/spacing)+1},(_,i)=>{
 const meters=Math.min(length,i*spacing);
 return {lng:meters/111195,lat:0,elevation:200+meters*grade/100};
});
assert.equal(analyzeElevation(drop(200,-9.9))?.steepDrops.length,0);
const shortDrop=analyzeElevation(drop(200,-10.1))!;
assert.equal(shortDrop.steepDrops.length,1);
assert.equal(shortDrop.descents.length,0);
assert.ok(shortDrop.steepDrops[0].grade<=-10);
assert.equal(analyzeElevation(drop(90,-20))?.steepDrops.length,0,'A shorter drop must not bypass the distance threshold');
assert.equal(analyzeElevation(drop(300,15))?.steepDrops.length,0,'Uphill sections do not warn');
assert.equal(analyzeElevation(drop(200,-12,50))?.steepDrops.length,1,'Point density must not hide a short drop');
const twoDrops=Array.from({length:101},(_,i)=>{
 const distance=i*10;
 let height=200;
 if(distance<=200)height-=distance*.12;
 else if(distance<=500)height=176+(distance-200)*.10;
 else if(distance<=700)height=206-(distance-500)*.12;
 else height=182;
 return {lng:distance/111195,lat:0,elevation:height};
});
assert.equal(analyzeElevation(twoDrops)?.steepDrops.length,2,'Separate drops need separate warnings');
const spike=drop(500,0);spike[25]={...spike[25],elevation:170};
assert.equal(analyzeElevation(spike)?.steepDrops.length,0,'A single low elevation sample is not a sustained drop');
assert.equal(analyzeElevation([{lng:0,lat:0},{lng:.01,lat:0}]),null);
console.log('PASS: short steep drops warn at 10% over 100 m, independently of long descents; gentle, uphill, short and isolated-noise cases do not warn.');
