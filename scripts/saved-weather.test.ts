import assert from 'node:assert/strict';
import {coordinate, createRouteDocument, RouteEditor} from '../web/mapper/upstream/packages/engine/src/index';
import {encodeRoutePayload} from '../web/mapper/route-payload';
import {documentFromSavedRoute} from '../web/mapper/route-document';
import {currentForecast, forecastKey, readWeatherPlan, validWeatherPoints, weatherKey, type SavedWeatherPlan} from '../web/mapper/saved-weather';
import {PublicWeather} from '../web/mapper/PublicWeather';
import {HookHarness, text} from './mapper-hooks-harness';

const a = coordinate(-80, 43), b = coordinate(-80.01, 43.01);
const route = {...createRouteDocument({id:'forecast-route', name:'Sunday ride'}), waypoints:[{id:'a',coordinate:a},{id:'b',coordinate:b}],
  segments:[{id:'ab',startWaypointId:'a',endWaypointId:'b',geometry:{type:'LineString' as const,coordinates:[a,b]},elevations:[100,120]}]};
const points = Array.from({length:8}, () => ({time:'2026-11-21T12:00:00Z',temperatureC:10,precipitationProbability:20,windSpeedKph:15,windGustKph:22,windFromDegrees:90}));
const start = '2026-11-21T11:00:00.000Z', speed = 24;
const plan: SavedWeatherPlan = {start,speed,showWind:true,forecast:{key:forecastKey(route,start,speed,'road'),checkedAt:'2026-11-20T12:00:00Z',points}};
const editor = new RouteEditor({...route,extensions:{[weatherKey]:{primary:plan}}});
const payload = encodeRoutePayload(editor.document, () => 'road');
const restored = documentFromSavedRoute({Name:'Sunday ride',Variants:{version:1,mapperDocument:JSON.parse(JSON.stringify(payload.document)),variants:[]}});
assert.deepEqual(readWeatherPlan(restored),plan,'Saving and loading must preserve the forecast and ride settings');
assert.ok(currentForecast(restored,readWeatherPlan(restored)!,'road'),'A saved forecast remains valid after serialization');
assert.equal(currentForecast(restored,{...plan,speed:25},'road'),undefined);
assert.equal(currentForecast(restored,{...plan,start:'2026-11-22T11:00:00.000Z'},'road'),undefined);
assert.equal(currentForecast(restored,plan,'mtb'),undefined);
const changed = {...restored,segments:[{...restored.segments[0],geometry:{type:'LineString' as const,coordinates:[a,coordinate(-80.02,43.02)]}}]};
assert.equal(currentForecast(changed,plan,'road'),undefined,'Do not show a forecast for another shape');
const loop={...restored,closed:true,segments:[{...restored.segments[0],geometry:{type:'LineString' as const,coordinates:[a,b,a]},elevations:[100,120,100]}]};
const loopPlan={...plan,forecast:{...plan.forecast!,key:forecastKey(loop,start,speed,'road')}};
assert.equal(currentForecast({...loop,extensions:{...loop.extensions,'retki.circuit':{primary:2}}},loopPlan,'road'),undefined,'Lap changes alter arrival times');
assert.equal(readWeatherPlan({...restored,activeVariantId:'other'}),undefined,'Never substitute another variant’s forecast');
assert.equal(validWeatherPoints([...points.slice(1)]),false);
assert.equal(validWeatherPoints([{...points[0],time:''},...points.slice(1)]),false);
assert.equal(validWeatherPoints([{...points[0],precipitationProbability:150},...points.slice(1)]),false);
const malformed = {...plan,forecast:{...plan.forecast!,points:[{temperatureC:null}]}};
assert.equal(readWeatherPlan({...route,extensions:{[weatherKey]:{primary:malformed as any}}})?.forecast,undefined);
let requests=0;
const originalFetch=globalThis.fetch;
globalThis.fetch=(async()=>{requests++;throw new Error('Public forecasts must not fetch');}) as any;
try {
  const publicView=new HookHarness(()=>PublicWeather({route:restored,rideType:'road',map:null}));
  assert.match(text(publicView.flush()),/Saved forecast/);
  assert.match(text(publicView.value),/Nov/);
  assert.equal(requests,0);
  publicView.dispose();
  const stale=new HookHarness(()=>PublicWeather({route:changed,rideType:'road',map:null}));
  assert.equal(stale.flush(),null);stale.dispose();
} finally {globalThis.fetch=originalFetch;}
console.log('PASS: weather survives save/reload; public snapshots are dated, variant-specific and invalidated when ride timing or geometry changes.');
