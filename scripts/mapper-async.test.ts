import assert from 'node:assert/strict';
import {HookHarness, nodes, text} from './mapper-hooks-harness';
import {StopsFinder} from '../web/mapper/StopsFinder';
import {ShareRoute} from '../web/mapper/ShareRoute';
import {RidePlan} from '../web/mapper/RidePlan';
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

// Returning to the same geometry must not revive an older request.
{
 const editor = fixture(); let route = editor.document;
 const planner = {state: {status:'idle'}, subscribe: () => () => {}} as any;
 const pending: any[] = [];
 globalThis.fetch = ((_url: string, options: any) => {const request = deferred(); pending.push({...request, signal:options.signal}); return request.promise;}) as any;
 const h = new HookHarness(() => StopsFinder({route, editor, planner, api:'/routes', getMap: () => null}));
 click(h, 'Explore');
 const initial = route;
 route = {...route, segments: [{...route.segments[0], geometry: {type:'LineString', coordinates:[coordinate(25,60), coordinate(25.1,60.1)]}}]}; h.render();
 assert.equal(pending[0].signal.aborted, true);
 route = initial; h.render(); click(h, 'Explore');
 pending[1].resolve(response({amenities:[amenity('Latest café')]})); await tick(); h.flush();
 pending[0].resolve(response({amenities:[amenity('Stale café')]})); await tick(); h.flush();
 assert.match(text(h.value), /Latest café/); assert.doesNotMatch(text(h.value), /Stale café/);
 h.dispose();
}

// One failed category must not throw away the other category's results.
{
 const editor = fixture(), planner = {state:{status:'idle'}, subscribe:() => () => {}} as any;
 globalThis.fetch = (async (url: string) => response(url.endsWith('cafe') ? {amenities:[amenity('Available café')]} : {placesUnavailable:true})) as any;
 const h = new HookHarness(() => StopsFinder({route:editor.document, editor, planner, api:'/routes', getMap:() => null}));
 h.flush(); nodes(h.value).filter(node => node.type === 'input')[1].props.onChange({target:{checked:true}}); h.flush();
 click(h,'Explore'); await tick(); h.flush();
 assert.match(text(h.value), /Available café/); assert.match(text(h.value), /Food places couldn’t/);
 click(h,'Add'); planner.state = {status:'error', error:new Error('No cycling connection')}; h.render();
 assert.match(text(h.value), /could not be routed/); assert.doesNotMatch(text(h.value), /Added “/);
 h.dispose();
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

console.log('PASS: request cancellation, stale stop responses, partial results, failed detours, malformed forecasts, and draft write ordering.');
