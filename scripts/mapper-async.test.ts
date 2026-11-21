import './saved-weather.test';
import './terrain-sampling.test';
import './waypoint-icons.test';
import './climb-profile.test';
import './new-route-dialog.test';
import './route-style-editor.test';
import './stop-clusters.test';
import './route-music-player.test';
import './route-music.test';
import './cursor-playback.test';
import './playback-buttons.test';
import './playback-arrows.test';
import './pace-comparison.test';
import './pace-images.test';
import './route-cursor.test';
import './route-playback.test';
import './public-presentation.test';
import './planned-stops.test';
import './stop-detour.test';
import './custom-cursor.test';
import {useRouteSurfaces} from '../web/mapper/upstream/editor/useRouteSurfaces';
import {geometryKey} from '../web/mapper/surfaces';
import './feature-flags.test';
import './wind-compass.test';
import './surface-overlays.test';
import './stop-popup-layout.test';
import './route-payload.test';
import assert from 'node:assert/strict';
import {HookHarness, nodes, text} from './mapper-hooks-harness';
import {MapGlRenderer} from '../web/mapper/upstream/packages/map-gl/src/map-gl-renderer';
import {StopsFinder} from '../web/mapper/StopsFinder';
import {ShareRoute} from '../web/mapper/ShareRoute';
import {RidePlan} from '../web/mapper/RidePlan';
import {readWeatherPlan, weatherKey} from '../web/mapper/saved-weather';
import {PublicWeather} from '../web/mapper/PublicWeather';
import {RoutingPreferences} from '../web/mapper/RoutingPreferences';
import {RouteSession} from '../web/mapper/route-session';
import {useRouteDraft} from '../web/mapper/upstream/packages/react/src/use-route-draft';
import {coordinate, createRouteDocument, RouteEditor} from '../web/mapper/upstream/packages/engine/src/index';

(globalThis as any).window = {setTimeout, clearTimeout};
(globalThis as any).localStorage = {getItem: () => null, setItem: () => {}};
function deferred<T = any>() {
 let resolve!: (value: T) => void;
 let reject!: (error: Error) => void;
 const promise = new Promise<T>((done, fail) => {resolve = done; reject = fail;});
 return {promise, resolve, reject};
}
const tick = async () => {for (let i = 0; i < 12; i++) await Promise.resolve();};
const delay = () => new Promise(resolve => setTimeout(resolve, 5));
const response = (data: any) => ({ok: true, json: async () => data});
function fixture() {
 const raw = createRouteDocument({id: crypto.randomUUID()});
 return new RouteEditor({...raw, waypoints: [{id: 'a', coordinate: coordinate(24,60)}, {id: 'b', coordinate: coordinate(24.1,60.1)}], segments: [{id: 'ab', startWaypointId: 'a', endWaypointId: 'b', geometry: {type:'LineString', coordinates:[coordinate(24,60),coordinate(24.1,60.1)]}}]});
}
const amenity = (name: string) => ({kind:'cafe', name, longitude:24.04, latitude:60.04, distanceAlongMeters:400, offRouteMeters:20});
const click = (h: HookHarness<any>, label: string) => {
 const button = nodes(h.flush()).find(node => node.type === 'button' && text(node).includes(label));
 assert.ok(button, `Missing button: ${label}; found ${text(h.value)}`); button.props.onClick(); h.flush();
};

// A gateway may return HTML during an outage. Keep previous results and show
// an actionable error rather than exposing JSON parser errors to riders.
for (const [status, expected] of [
 [200, /returned an invalid response/],
 [503, /temporarily unavailable \(HTTP 503\)/],
 [504, /search timed out/],
] as const) {
 const editor=fixture(), planner={state:{status:'idle'},subscribe:()=>()=>{}} as any;
 let failed=false;
 globalThis.fetch=(async()=>failed
  ? new Response('<!DOCTYPE html><title>Unavailable</title>', {status,headers:{'Content-Type':'text/html'}})
  : response({amenities:[amenity('Keep this café')]})) as any;
 const h=new HookHarness(()=>StopsFinder({route:editor.document,editor,planner,api:'/routes',getMap:()=>null}));
 click(h,'Find cafés & food'); await tick();h.flush();
 failed=true;click(h,'Search again');await tick();await delay();h.flush();
 const message=text(h.value);
 assert.match(message,/Keep this café/);
 assert.match(message,expected);
 assert.doesNotMatch(message,/Unexpected token|DOCTYPE|No stops found/);
 assert.equal(nodes(h.value).find(node=>node.type==='button'&&text(node)==='Search again')?.props.disabled,false);
 h.dispose();
}

// Returning to the same geometry must not revive an older request.
{
 const editor = fixture(); let route = editor.document;
 const planner = {state: {status:'idle'}, subscribe: () => () => {}} as any;
 const pending: any[] = [];
 globalThis.fetch = ((_url: string, options: any) => {const request = deferred(); pending.push({...request, signal:options.signal}); return request.promise;}) as any;
 const h = new HookHarness(() => StopsFinder({route, editor, planner, api:'/routes', getMap: () => null}));
 click(h, 'Find cafés & food');
 const initial = route;
 route = {...route, segments: [{...route.segments[0], geometry: {type:'LineString', coordinates:[coordinate(25,60), coordinate(25.1,60.1)]}}]}; h.render();
 assert.equal(pending[0].signal.aborted, true);
 route = initial; h.render(); click(h, 'Find cafés & food');
 pending[1].resolve(response({amenities:[amenity('Latest café')]})); await tick(); h.flush();
 pending[0].resolve(response({amenities:[amenity('Stale café')]})); await tick(); h.flush();
 assert.match(text(h.value), /Latest café/); assert.doesNotMatch(text(h.value), /Stale café/);
 h.dispose();
}

// One failed category must not throw away the other category's results.
{
 const editor = fixture(), planner = {state:{status:'idle'}, subscribe:() => () => {}, insertWaypoint:async () => {throw new Error('No cycling connection');}} as any;
 globalThis.fetch = (async (url: string) => response(url.endsWith('cafe') ? {amenities:[amenity('Available café')]} : {placesUnavailable:true})) as any;
 const h = new HookHarness(() => StopsFinder({route:editor.document, editor, planner, api:'/routes', getMap:() => null}));
 h.flush(); nodes(h.value).filter(node => node.type === 'input')[1].props.onChange({target:{checked:true}}); h.flush();
 click(h,'Find cafés & food'); await tick(); h.flush();
 assert.match(text(h.value), /Available café/); assert.match(text(h.value), /Food places couldn’t/);
 const original = editor.document;
 click(h,'Add'); await tick(); h.flush();
 assert.equal(editor.document, original); assert.equal(planner.state.status, 'idle');
 assert.match(text(h.value), /could not be added: No cycling connection/); assert.doesNotMatch(text(h.value), /Added “/);
 h.dispose();
}

// A shared provider outage is one error, not the same message per category.
{
 const editor=fixture(),planner={state:{status:'idle'},subscribe:()=>()=>{}} as any;
 const message="Map data couldn't be reached. Try again in a minute.";
 globalThis.fetch=(async()=>({...response({error:message}),ok:false})) as any;
 const h=new HookHarness(()=>StopsFinder({route:editor.document,editor,planner,api:'/routes',getMap:()=>null}));
 h.flush();nodes(h.value).filter(node=>node.type==='input')[1].props.onChange({target:{checked:true}});h.flush();
 click(h,'Find cafés & food');await tick();h.flush();
 const alerts=nodes(h.value).filter(node=>node.props?.role==='alert');
 assert.equal(alerts.length,1);assert.equal(text(alerts[0]),message,'One outage message covers both failed categories');
 assert.doesNotMatch(text(h.value),/No stops found/,'Provider failure cannot masquerade as an empty search');
 h.dispose();
}

// Duplicate clicks share the pending check; leaving the panel cancels it.
{
 const editor = fixture(), original = editor.document, check = deferred(); let calls = 0, signal: AbortSignal | undefined;
 const planner = {state:{status:'idle'}, subscribe:() => () => {}, insertWaypoint:async (_command: unknown, nextSignal: AbortSignal) => {calls++;signal=nextSignal;await check.promise;}} as any;
 globalThis.fetch = (async () => response({amenities:[amenity('Pending café')]})) as any;
 const h = new HookHarness(() => StopsFinder({route:editor.document, editor, planner, api:'/routes', getMap:() => null}));
 click(h,'Find cafés & food'); await tick();h.flush();click(h,'Add');click(h,'Add');
 assert.equal(calls,1);assert.equal(editor.document,original);
 h.dispose();assert.equal(signal?.aborted,true);check.resolve(undefined);await tick();
 assert.equal(editor.document,original);assert.equal(editor.canUndo,false);
}

// Routing/geometry changes and failed refreshes must not discard found places.
{
 const editor = fixture();let route=editor.document,failSearch=false;
 const planner = {state:{status:'idle'},subscribe:() => () => {},insertWaypoint:async () => {throw new Error('No cycling connection');}} as any;
 globalThis.fetch=(async () => response(failSearch?{placesUnavailable:true}:{amenities:[amenity('Keep this café')]})) as any;
 const h=new HookHarness(() => StopsFinder({route,editor,planner,api:'/routes',getMap:()=>null}));
 click(h,'Find cafés & food');await tick();h.flush();
 click(h,'Add');await tick();h.flush();
 assert.match(text(h.value),/Keep this café/);assert.match(text(h.value),/Your route hasn’t been changed/);
 route={...route,segments:[{...route.segments[0],geometry:{type:'LineString',coordinates:[coordinate(24,60),coordinate(24.2,60.2)]}}]};h.render();
 assert.match(text(h.value),/Keep this café/);assert.match(text(h.value),/distances are from your last search/);
 failSearch=true;click(h,'Search again');assert.match(text(h.value),/Keep this café/);
 await tick();h.flush();assert.match(text(h.value),/Keep this café/);assert.match(text(h.value),/couldn’t be checked/);
 h.dispose();
}

// Hiding points removes search pins and open popups without losing results.
{
 const originalDocument = globalThis.document;
 const originalResize = globalThis.ResizeObserver, originalFrame = globalThis.requestAnimationFrame, originalCancel = globalThis.cancelAnimationFrame;
 (globalThis as any).ResizeObserver = class {observe() {} disconnect() {}};
 globalThis.requestAnimationFrame = () => 1; globalThis.cancelAnimationFrame = () => {};
 class Element {
  className = ''; title = ''; textContent = ''; disabled = false; removed = false;
  style = {transform:'',display:''}; classList = {add() {}};
  listeners: Record<string, Function> = {};
  setAttribute() {} append() {} remove() {this.removed = true;}
  addEventListener(type: string, handler: Function) {this.listeners[type] = handler;}
 }
 const pins: any[] = [], popups: any[] = [];
 class Marker {
  removed = false;
  constructor(readonly options: any) {pins.push(this);}
  setLngLat() {return this;} addTo() {return this;} remove() {this.removed = true;}
 }
 class Popup {
  removed = false;
  constructor() {popups.push(this);}
  setLngLat() {return this;} setDOMContent() {return this;} addTo() {return this;}
  on() {} off() {} remove() {this.removed = true;}
 }
 (globalThis as any).document = {createElement: () => new Element(),createElementNS: () => new Element()};
 (window as any).mapboxgl = {Marker, Popup};
 try {
  const editor = fixture(), planner = {state:{status:'idle'}, subscribe:() => () => {}} as any;
  let visible = true, requests = 0;
  const compassCards: Element[] = [];
  const sources=new Map<string,any>(),layers=new Set<string>();
  const map = {
    isStyleLoaded:()=>true,isSourceLoaded:()=>true,getBounds:()=>({contains:()=>true}),
    getSource:(id:string)=>sources.get(id),addSource:(id:string,source:any)=>{sources.set(id,source);},removeSource:(id:string)=>{sources.delete(id);},
    getLayer:(id:string)=>layers.has(id),addLayer:(layer:any)=>{layers.add(layer.id);},removeLayer:(id:string)=>{layers.delete(id);},
    querySourceFeatures:(id:string)=>sources.get(id).data.features,
getContainer:() => ({ownerDocument:{querySelector:() => null},querySelector:() => null}),getBearing:()=>0,on() {},off() {},addControl(control:any) {compassCards.push(control.onAdd());},removeControl(control:any) {control.onRemove();}}, getMap = () => map;
  globalThis.fetch = (async () => {requests++; return response({amenities:[amenity('Coffee')]});}) as any;
  const h = new HookHarness(() => StopsFinder({route:editor.document, editor, planner, api:'/routes', getMap, markersVisible:visible}));
  click(h, 'Find cafés & food'); await tick(); h.flush();
  assert.equal(pins.length, 1);
  pins[0].options.element.listeners.click({stopPropagation() {}}); h.flush();
  assert.equal(popups.length, 1);
  visible = false; h.render();
  assert.equal(pins[0].removed, true); assert.equal(popups[0].removed, true);
  assert.match(text(h.value), /Coffee/);
  visible = true; h.render();
  assert.equal(pins.length, 2); assert.equal(pins[1].removed, false);
  assert.equal(popups.length, 1, 'Closed popups must not reopen');
  assert.equal(requests, 1, 'Toggling visibility must reuse search results');
  h.dispose(); assert.equal(pins[1].removed, true);
  // Weather is now one HUD control and never creates route markers.
  globalThis.fetch = (async () => response({points:Array.from({length:8}, () => ({time:'2026-11-13T12:00', temperatureC:10, precipitationProbability:0, windSpeedKph:12, windGustKph:18, windFromDegrees:90}))})) as any;
  let weatherRoute=editor.document;
  const weather = new HookHarness(() => RidePlan({route:weatherRoute, rideType:'road', api:'/routes', getMap, onChange:plan=>{weatherRoute={...weatherRoute,extensions:{...weatherRoute.extensions,[weatherKey]:{primary:plan}}};}}));
  const beforeWeather = pins.length;
  click(weather, 'Check wind'); await tick(); weather.flush();
  assert.equal(pins.length, beforeWeather, 'Forecasts must not add scattered map markers');
  assert.equal(compassCards.length,1,'One forecast creates one compass control');
  assert.equal(readWeatherPlan(weatherRoute)?.forecast?.points.length,8,'Checking weather must persist the forecast into the document');
  const reloaded = new HookHarness(()=>RidePlan({route:weatherRoute,rideType:'road',api:'/routes'}));
  assert.ok(nodes(reloaded.flush()).some(node=>node.type=== 'button' && text(node)==='Check again'),'Reloading must restore the checked forecast');
  reloaded.dispose();
  visible = false; weather.render();
  assert.equal(compassCards[0].removed,false,'Hiding route markers does not hide the compass HUD');
  const windToggle=nodes(weather.value).find(node=>node.type==='input'&&node.props.type==='checkbox');
  windToggle.props.onChange({target:{checked:false}});weather.flush();
  assert.equal(compassCards[0].removed,true);
  nodes(weather.value).find(node=>node.type==='input'&&node.props.type==='checkbox').props.onChange({target:{checked:true}});weather.flush();
  assert.equal(compassCards.length,2);
  weatherRoute={...weatherRoute,segments:[{...weatherRoute.segments[0],geometry:{type:'LineString',coordinates:[coordinate(25,60),coordinate(25.1,60.1)]}}]};
  weather.render();assert.equal(compassCards[1].removed,true,'An out-of-date forecast must remove the compass');
  weather.dispose();
  let publicMap:typeof map|null=null;
  // Restore a valid saved forecast for the original shape.
  const savedRoute=weatherRoute;
  const validRoute={...savedRoute,segments:editor.document.segments};
  const publicWeather=new HookHarness(()=>PublicWeather({route:validRoute,rideType:'road',map:publicMap}));
  const count=compassCards.length;publicWeather.flush();
  assert.equal(compassCards.length,count);
  publicMap=map;publicWeather.render();
  assert.equal(compassCards.length,count+1,'A saved public compass mounts when the map finishes loading');
  publicWeather.dispose();assert.equal(compassCards.at(-1)!.removed,true);
 } finally {globalThis.document = originalDocument; globalThis.ResizeObserver = originalResize; globalThis.requestAnimationFrame = originalFrame; globalThis.cancelAnimationFrame = originalCancel; delete (window as any).mapboxgl;}
}

// Waypoint and section visibility survives document updates and map style changes.
for (const sectionsVisible of [false,true]) {
 const originalObserver = globalThis.ResizeObserver;
 const originalDocument = globalThis.document, originalPath = globalThis.Path2D;
 globalThis.document = {createElement:()=>({getContext:()=>({clearRect(){},save(){},restore(){},translate(){},scale(){},fill(){},getImageData(){return {width:64,height:64,data:new Uint8ClampedArray(64*64*4)};}})})} as any;
 globalThis.Path2D = class {} as any;

 let resized!: () => void, observed: unknown, disconnected = false;
 globalThis.ResizeObserver = class {constructor(callback: () => void) {resized = callback;} observe(element: unknown) {observed = element;} disconnect() {disconnected = true;}} as any;
 const cameraCalls: string[] = [];
 let fitted: any;
 const events: Record<string, Function> = {};
 const layers = new Map<string, any>(), sources = new Map<string, any>();
 const map = {
  dragPan:{enable() {}},
  addControl() {}, on(type: string, ...args: any[]) {if(args.length === 1) events[type] = args[0];},
  addSource(id: string, spec: any) {sources.set(id, {data:spec.data, setData(data: any) {this.data=data;}});}, getSource(id: string) {return sources.get(id);},
  addLayer(layer: any) {layers.set(layer.id, {...layer, paint:{...layer.paint}, layout:{...layer.layout}});}, getLayer(id: string) {return layers.get(id);},
  setLayoutProperty(id: string, name: string, value: any) {assert.ok(layers.has(id)); layers.get(id).layout[name] = value;},
  resize() {cameraCalls.push('resize');},
  fitBounds(_bounds: unknown, options: unknown) {cameraCalls.push('fit'); fitted = options;},
  setPaintProperty(id: string, name: string, value: unknown) {layers.get(id).paint[name] = value;}, hasImage() {return false;}, addImage() {}, removeImage() {}, remove() {},
 };
 const renderer = new MapGlRenderer({id:'test', defaultStyle:'test', createMap:() => map, createNavigationControl:() => ({}),createBounds:() => ({extend() {return this;}})} as any, {sectionsVisible,fitPadding:()=>({top:90,right:90,bottom:45,left:400})});
 const route = {...fixture().document, sections:[{id:'section',start:{segmentId:'ab',offset:0},end:{segmentId:'ab',offset:1},name:'Test section'}]};
 const before=JSON.stringify(route);
 const container = {} as HTMLElement;
 const session = renderer.mount(container, route);
 assert.equal(observed, container);
 resized(); assert.deepEqual(cameraCalls, ['resize'], 'Container changes resize the map without a window resize');
 session.fitToRoute();
 assert.deepEqual(cameraCalls.slice(-2), ['resize','fit'], 'Fit must use current canvas dimensions');
 assert.deepEqual(fitted, {maxZoom:15,padding:{top:90,right:90,bottom:45,left:400},retainPadding:false});
 const assertSections=()=>{
  assert.equal(sources.get('the-mapper-sections').data.features.length,sectionsVisible?1:0);
  assert.equal(sources.get('the-mapper-section-boundaries').data.features.length,sectionsVisible?2:0);
  assert.equal(JSON.stringify(route),before,'Presentation flags must never mutate stored route data');
 };
 session.setWaypointVisibility!(false);
 events['style.load']();
 assertSections();
 session.setDocument({...route,name:'Updated'});assertSections();
 assert.equal(layers.get('the-mapper-route-casing').paint['line-opacity'], 0, 'Route colours do not get a forced white outline');
 session.setDocument({...route,style:{...route.style,casingColor:'#ffffff'}});
 assert.equal(layers.get('the-mapper-route-casing').paint['line-opacity'], .88, 'Saved explicit outlines still render');
 session.setDocument(route);

 const pointLayers = () => [...layers.values()].filter(layer => /the-mapper-(waypoint|marker)/.test(layer.id));
 assert.equal(pointLayers().length, 10);
 const surfaceDashes = layers.get('the-mapper-route-overlays-dashed');
 assert.ok(surfaceDashes.paint['line-width'] < 2,'Surface detail must remain a fine stroke');
 assert.deepEqual(surfaceDashes.paint['line-dasharray'],[1,3]);
 assert.deepEqual(surfaceDashes.paint['line-opacity'],['get','opacity'],'Surface texture must not disappear at overview zooms');
 const surfaceDots = layers.get('the-mapper-route-overlays-dotted');
 assert.ok(surfaceDots.paint['line-width'] < 2,'Surface dots remain fine rather than square blocks');
 assert.deepEqual(surfaceDots.paint['line-dasharray'],[0.1,3]);
 assert.deepEqual(surfaceDots.paint['line-opacity'],['get','opacity'],'Unpaved texture stays visible at overview zooms');
 const arrow = layers.get('the-mapper-route-arrows');
 assert.equal(arrow.layout['icon-image'], 'the-mapper-direction-chevron');
 assert.equal(layers.get('the-mapper-waypoint-labels').layout['icon-allow-overlap'], true, 'Endpoint icons stay visible near other symbols');
 assert.equal(layers.get('the-mapper-waypoint-labels').layout['text-optional'], true, 'Label collisions cannot hide the flags');
 assert.equal(arrow.layout['symbol-spacing'], 200);
 assert.equal(arrow.layout['icon-size'].at(-1), 1.05, 'Default arrows stay compact when zoomed in');
 assert.ok(pointLayers().every(layer => layer.layout.visibility === 'none'));
 session.setWaypointVisibility!(true);
 assert.ok(pointLayers().every(layer => layer.layout.visibility === 'visible'));
 session.setWaypointVisibility!(false);
 events.styledataloading(); events['style.load']();assertSections();
 assert.ok(pointLayers().every(layer => layer.layout.visibility === 'none'));
 session.setDocument({...fixture().document, style:{direction:{enabled:false,size:2,spacing:90}}});
 const customisedArrow = layers.get('the-mapper-route-arrows');
 assert.equal(customisedArrow.layout.visibility, 'none');
 assert.equal(customisedArrow.layout['icon-size'],2, 'Saved arrow sizes remain customisable');
 assert.equal(customisedArrow.layout['symbol-spacing'],90);
 session.destroy();
 assert.equal(disconnected, true, 'Resize observation ends before removing the map');
 globalThis.ResizeObserver = originalObserver;
 globalThis.document = originalDocument;globalThis.Path2D = originalPath;
}

// Changing forecast inputs cancels the old request; incomplete forecasts are errors.
{
 const editor = fixture(); let route = editor.document;
 const pending: any[] = [];
 globalThis.fetch = ((_url: string, options: any) => {const request = deferred(); pending.push({...request, signal: options.signal}); return request.promise;}) as any;
 const h = new HookHarness(() => RidePlan({route, rideType:'road', api:'/routes'}));
 click(h,'Check wind');
 nodes(h.value).find(node => node.type === 'input' && node.props.type === 'number').props.onChange({target:{value:'30'}}); h.flush();
 assert.equal(pending[0].signal.aborted, true);
 click(h,'Check wind');
 pending[1].resolve(response({points:[]})); await tick(); h.flush();
 assert.match(text(h.value), /forecast response was incomplete/);
 pending[0].resolve(response({points:[]})); await tick(); h.flush();
 assert.match(text(h.value), /forecast response was incomplete/);
 h.dispose();
}

// Capture edits during recovery, serialize writes, and stop scheduling on unmount.
{
 const editor = fixture(), loading = deferred(), writes: any[] = [];
 const store = {load: () => loading.promise, save: (doc: any) => {const write = deferred(); writes.push({doc,...write}); return write.promise;}, remove: async () => {}} as any;
 const h = new HookHarness(() => useRouteDraft(editor,store,0)); h.flush();
 editor.execute({type:'route.rename',name:'During load'});
 loading.resolve(undefined); await tick(); await delay(); await tick();
 assert.equal(writes[0].doc.name,'During load');
 editor.execute({type:'route.rename',name:'Newer edit'}); await delay();
 assert.equal(writes.length,1,'New write waits for the older write');
 writes[0].resolve(undefined); await tick();
 assert.equal(writes[1].doc.name,'Newer edit');
 h.dispose(); writes[1].resolve(undefined); await tick();
 editor.execute({type:'route.rename',name:'After unmount'}); await delay();
 assert.equal(writes.length,2);
}
// A failed local write must report an error and must not poison subsequent writes.
{
 const editor = fixture(); let failing = true;
 const store = {load: async () => undefined, save: async () => {if (failing) throw new Error('Storage quota exceeded');}, remove: async () => {}} as any;
 const h = new HookHarness(() => useRouteDraft(editor,store,0)); h.flush(); await tick();
 editor.execute({type:'route.rename',name:'Cannot store'}); await delay(); await tick();
 assert.equal(h.flush(),'error');
 failing = false;
 editor.execute({type:'route.rename',name:'Recovered storage'}); await delay(); await tick();
 assert.equal(h.flush(),'ready'); h.dispose();
}

// A denied share sheet is not a user cancellation.
{
 (globalThis as any).location = {origin:'https://retki.test'};
 (globalThis as any).document = {title:'Test route'};
 (globalThis as any).matchMedia = () => ({matches:true});
 let failure = new DOMException('Permission denied', 'NotAllowedError');
 Object.defineProperty(globalThis,'navigator',{configurable:true, value:{share:async () => {throw failure;}}});
 const props = {publication:{published:false, publicURL:''}, publish:async () => ({published:true,publicURL:'/r/test'}), onChange:() => {}};
 const h = new HookHarness(() => ShareRoute(props));
 h.flush();
 assert.equal(nodes(h.value).some(node => node.props?.className === 'retki-share__panel'), false);
 click(h,'Share'); await tick(); h.flush();
 assert.match(text(h.value), /Permission denied/);
 failure = new DOMException('Canceled', 'AbortError');
 click(h,'Share'); await tick(); h.flush();
 assert.doesNotMatch(text(h.value), /Permission denied|Canceled/);
 h.dispose();
}

console.log('PASS: shared marker visibility, popup cleanup, style reloads, request cancellation, stale stop responses, partial results, failed detours, malformed forecasts, and draft write ordering.');

// Profile controls follow the active variant's value and send the routing IDs,
// including mountain_bike rather than the abbreviated label shown to the user.
{
 let value = 'road';
 const changes: string[] = [];
 const h = new HookHarness(() => RoutingPreferences({value, onChange: next => {changes.push(next); value = next;}}));
 const inputs = () => nodes(h.flush()).filter(node => node.type === 'input');
 assert.deepEqual(inputs().filter(node => node.props.checked).map(node => node.props.value), ['road']);
 inputs().find(node => node.props.value === 'mountain_bike')!.props.onChange(); h.render();
 assert.deepEqual(changes, ['mountain_bike']);
 assert.deepEqual(inputs().filter(node => node.props.checked).map(node => node.props.value), ['mountain_bike']);
 value = 'gravel'; h.render();
 assert.deepEqual(inputs().filter(node => node.props.checked).map(node => node.props.value), ['gravel']);
 assert.deepEqual(changes, ['mountain_bike'], 'Switching variants must not change their routing profile');
 h.dispose();
}

// Starting another route must remove the current draft and prevent pagehide or
// an already queued autosave from restoring the draft on the next home page.
{
 const originalStorage = globalThis.localStorage;
 const stored = new Map<string,string>();
 globalThis.localStorage = {getItem:(key:string)=>stored.get(key)??null,setItem:(key:string,value:string)=>stored.set(key,value),removeItem:(key:string)=>stored.delete(key)} as any;
 try {
  const editor = fixture();
  const session = new RouteSession({editor,api:'/api/routes',initial:null,encode:()=>({})});
  await session.draftStore.save(editor.document);
  assert.ok(stored.has('retki.mapper-draft.new'));
  session.discardForNewRoute();
  await session.draftStore.save(editor.document);
  assert.equal(stored.has('retki.mapper-draft.new'),false);
  const next = new RouteSession({editor:fixture(),api:'/api/routes',initial:null,encode:()=>({})});
  assert.equal(next.recovery,undefined);
  const pending = deferred();
  globalThis.fetch = (()=>pending.promise) as any;
  const save = next.save();
  assert.throws(()=>next.discardForNewRoute(),/finish saving/);
  pending.reject(new Error('Offline'));
  await assert.rejects(save,/Offline/);
  next.discardForNewRoute();
 } finally { globalThis.localStorage=originalStorage; }
 console.log('PASS: New route clears its draft, blocks late autosaves and waits for an in-flight save.');
}

// Turning off surface detection also hides previously saved overlays. It must
// neither enrich the route nor delete saved evidence when disabled.
{
 const base=fixture().document;
 const route={...base,extensions:{...base.extensions,'retki.surfaces':{primary:{geometry:geometryKey(base),report:{provider:'test',checkedAt:new Date().toISOString(),totalMeters:100,segments:[{kind:'unpaved',lengthMeters:100}]}}}}} as any;
 const original=JSON.stringify(route);
 let available=false,calls=0;
 const provider={id:'test',enrich:async()=>{calls++;return {facts:[]};}};
 const h=new HookHarness(()=>useRouteSurfaces({route,enrichmentProvider:provider,surfaceAnalysisAvailable:available,plannerStatus:'idle',hasUnroutedWaypoints:false}));
 assert.equal(h.flush(),undefined);
 available=true;h.render();assert.ok(h.value?.length);
 available=false;h.render();assert.equal(h.value,undefined);
 assert.equal(calls,0);assert.equal(JSON.stringify(route),original);
 h.dispose();
 console.log('PASS: disabled surface detection hides saved overlays without requests or data changes.');
}

// Filtering loaded café results narrows the list without another provider call.
{
 const editor=fixture();let calls=0;
 const places=Array.from({length:12},(_,index)=>({...amenity(index===0?'Café des Amis':`Coffee ${index}`),address:index===1?'12 Dundas Street':'Hamilton'}));
 globalThis.fetch=(async()=>{calls++;return response({amenities:places});}) as any;
 const h=new HookHarness(()=>StopsFinder({route:editor.document,editor,planner:{state:{status:'idle'},subscribe:()=>()=>{}} as any,api:'/api/routes',getMap:()=>null}));
 click(h,'Find cafés');await tick();h.flush();
 const input=()=>nodes(h.value).find(node=>node.type==='input'&&node.props.type==='search');
 const rows=()=>nodes(h.value).filter(node=>node.type==='li');
 assert.equal(rows().length,12);assert.ok(input());
 input().props.onChange({target:{value:'CAFE DES'}});h.flush();assert.equal(rows().length,1);assert.match(text(rows()[0]),/Café des Amis/);
 input().props.onChange({target:{value:'dundas'}});h.flush();assert.equal(rows().length,1);assert.match(text(rows()[0]),/Coffee 1/);
 input().props.onChange({target:{value:'not a place'}});h.flush();assert.equal(rows().length,0);assert.match(text(h.value),/No places match this filter/);assert.doesNotMatch(text(h.value),/No stops found/);
 input().props.onChange({target:{value:''}});h.flush();assert.equal(rows().length,12);assert.equal(calls,1,'Typing and clearing a filter never re-searches providers');
 h.dispose();
 console.log('PASS: loaded café filters match names, accents and addresses, distinguish no matches, restore results and make no provider calls.');
}
