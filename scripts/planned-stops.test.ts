import assert from 'node:assert/strict';
import {coordinate,createRouteDocument,RouteEditor,type RouteVariantPath} from '../web/mapper/upstream/packages/engine/src/index';
import {plannedStops,placeWaypointData} from '../web/mapper/planned-stops';
import {compactRouteDocument,documentFromSavedRoute} from '../web/mapper/route-document';
import {renderPublicStops,publicStopPopup} from '../web/mapper/public-stops';
const base:RouteVariantPath={closed:false,geometryLocked:false,waypoints:[{id:'a',coordinate:coordinate(0,0)},{id:'b',coordinate:coordinate(.1,0),name:'Old café'}],segments:[{id:'leg',startWaypointId:'a',endWaypointId:'b',geometry:{type:'LineString',coordinates:[coordinate(0,0),coordinate(.1,0)]}}],sections:[],markers:[]};
assert.equal(plannedStops({...createRouteDocument({id:'imported'}),...base,waypoints:base.waypoints.map((point,index)=>({...point,name:index?'Finish':'Start'}))}).length,0,'Automatic GPX endpoint labels are not planned stops');
// Drawing points have generated labels, not an intention to stop there.
const drawing={...createRouteDocument({id:'drawing'}),...base,waypoints:base.waypoints.map((point,index)=>({...point,name:`Waypoint ${index+1}`}))};
assert.equal(plannedStops(drawing).length,0,'Ordinary drawing points must not appear in the public stop list or map pins');
const named={...drawing,waypoints:drawing.waypoints.map((point,index)=>({...point,name:index?'Bakedwarm':point.name}))};
assert.deepEqual(plannedStops(named).map(stop=>stop.name),['Bakedwarm'],'Older explicitly named cafés stay visible');
const explicit={...drawing,waypoints:drawing.waypoints.map((point,index)=>({...point,...(index?{data:{placeKind:'cafe'}}:{})}))};
assert.deepEqual(plannedStops(explicit).map(stop=>stop.name),['Waypoint 2'],'Explicit place metadata takes precedence over generated-looking names');
const editor=new RouteEditor({...createRouteDocument({id:'stops',name:'Stops'}),...base});
const place={source:'osm' as const,kind:'cafe' as const,name:'Coffee <script>',address:'12 Main St',openingHours:['Mon 08:00–16:00'],latitude:0,longitude:.03,distanceAlongMeters:0,offRouteMeters:0};
editor.execute({type:'waypoint.insert',segmentId:'leg',coordinate:coordinate(.03,0),name:place.name,data:placeWaypointData(place)});
const stops=plannedStops(editor.document);assert.equal(stops.length,2);assert.equal(stops[0].name,place.name);assert.equal(stops[0].kind,'cafe');assert.equal(stops[0].source,'osm');assert.equal(stops[0].address,place.address);assert.deepEqual(stops[0].openingHours,place.openingHours);assert.ok(stops[0].distanceM>3300&&stops[0].distanceM<3350);assert.equal(stops[1].kindLabel,'Stop','Older named detours remain visible without inventing their category');
editor.undo();assert.equal(plannedStops(editor.document).length,1);editor.redo();assert.deepEqual(plannedStops(editor.document),stops);
editor.execute({type:'variant.add',name:'With café'});const originalID=editor.document.activeVariantId!;
const alternate={...base,waypoints:base.waypoints.map((point,index)=>({...point,id:`alternate-${index}`,name:undefined})),segments:base.segments.map(segment=>({...segment,id:'alternate-leg',startWaypointId:'alternate-0',endWaypointId:'alternate-1'}))};editor.execute({type:'variant.add',name:'Without stops',path:alternate});assert.equal(plannedStops(editor.document).length,0,'Other variants do not inherit unrelated stops');
editor.execute({type:'variant.select',variantId:originalID});assert.deepEqual(plannedStops(editor.document).map(stop=>stop.name),stops.map(stop=>stop.name));
const saved=compactRouteDocument(editor.document);const reopened=documentFromSavedRoute({Variants:{version:2,mapperDocument:saved,variants:[]}});assert.deepEqual(plannedStops(reopened),plannedStops(editor.document),'Saved place metadata survives graph hydration');
const forward=editor.document.segments;editor.execute({type:'route.reverse'});editor.execute({type:'segments.replace',segments:[...forward].reverse().map(segment=>({...segment,startWaypointId:segment.endWaypointId,endWaypointId:segment.startWaypointId,geometry:{type:'LineString',coordinates:[...segment.geometry.coordinates].reverse()}}))},{history:'ignore'});const reversed=plannedStops(editor.document);assert.equal(reversed[0].name,'Old café');assert.equal(reversed[0].distanceM,0);assert.ok(reversed[1].distanceM>7700&&reversed[1].distanceM<7800,JSON.stringify(reversed));
const first={...base,waypoints:base.waypoints.map((point,index)=>({...point,...(index?{data:{placeKind:'cafe'}}:{})}))};const second={...base,waypoints:base.waypoints.map((point,index)=>({...point,...(index?{data:{placeKind:'food'}}:{})}))};
const migrated=new RouteEditor({...createRouteDocument({id:'legacy-places',name:'Legacy variants'}),...first,variants:[{id:'coffee',name:'Coffee',path:first},{id:'food',name:'Food',path:second}],activeVariantId:'coffee'});
assert.equal(plannedStops(migrated.document)[0].kind,'cafe');migrated.execute({type:'variant.select',variantId:'food'});assert.equal(plannedStops(migrated.document)[0].kind,'food','Migration cannot merge places with different metadata');
const noted=new RouteEditor(editor.document);noted.execute({type:'marker.add',anchor:{segmentId:noted.document.segments[0].id,offset:.5},kind:'viewpoint',label:'The lookout'});assert.ok(plannedStops(noted.document).some(stop=>stop.name==='The lookout'&&stop.kindLabel==='Viewpoint'));
const oldDocument=globalThis.document;
class Element{children:any[]=[];textContent='';className='';hidden=false;attributes:Record<string,string>={};listeners:Record<string,()=>void>={};constructor(readonly tag:string){}append(...children:any[]){this.children.push(...children);}replaceChildren(...children:any[]){this.children=children;}setAttribute(key:string,value:string){this.attributes[key]=value;}addEventListener(type:string,listener:()=>void){this.listeners[type]=listener;}}
const all=(element:Element):Element[]=>[element,...element.children.flatMap(all)];
globalThis.document={createElement:(tag:string)=>new Element(tag)} as any;
try{
 const section=new Element('section');let selected='';renderPublicStops(section as any,stops,stop=>{selected=stop.id;});assert.equal(section.hidden,false);assert.equal(all(section).filter(node=>node.tag==='li').length,2);const button=all(section).find(node=>node.tag==='button')!;button.listeners.click();assert.equal(selected,stops[0].id);assert.ok(all(section).some(node=>node.textContent===place.name),'Names remain plain text');
 const popup=publicStopPopup(stops[0]) as unknown as Element;assert.ok(all(popup).some(node=>node.textContent===place.address));assert.ok(all(popup).some(node=>node.textContent===place.openingHours[0]));assert.equal(all(popup).some(node=>node.tag==='button'),false,'Public place popups have no editing controls');renderPublicStops(section as any,[],()=>{});assert.equal(section.hidden,true);assert.equal(section.children.length,0);
}finally{globalThis.document=oldDocument;}
console.log('PASS: planned places persist and undo atomically, respect variants/reverse/migration, and render safe read-only public lists and popups.');
