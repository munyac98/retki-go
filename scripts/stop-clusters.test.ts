import assert from 'node:assert/strict';
import {mountStopClusters} from '../web/mapper/stop-clusters';
import type {StopPlace} from '../web/mapper/stop-popup';

const originalDocument=globalThis.document,originalWindow=globalThis.window;
class Element {
 className='';textContent='';title='';innerHTML='';type='';
 labels:Record<string,string>={};listeners:Record<string,(event:any)=>void>={};
 setAttribute(name:string,value:string){this.labels[name]=value;}
 addEventListener(name:string,handler:(event:any)=>void){this.listeners[name]=handler;}
}
globalThis.document={createElement:()=>new Element()} as any;
globalThis.window={matchMedia:()=>({matches:false})} as any;
const places:StopPlace[]=[{kind:'cafe',name:'Coffee',longitude:-79.8,latitude:43.3,distanceAlongMeters:200,offRouteMeters:30},{kind:'food',name:'Lunch',longitude:-79.801,latitude:43.301,distanceAlongMeters:300,offRouteMeters:40}];
const feature=(properties:any)=>({type:'Feature',geometry:{type:'Point',coordinates:[-79.8,43.3]},properties});
const cluster=feature({cluster:true,cluster_id:7,point_count:2});
let styleReady=true;
let features:any[]=[cluster,cluster];
const events=new Map<string,Set<(event?:any)=>void>>(),sources=new Map<string,any>(),layers=new Set<string>();
let expansion:Promise<number>=Promise.resolve(16),moves:any[]=[],errors:string[]=[],selected:StopPlace|undefined;
const map={
 isStyleLoaded:()=>styleReady,isSourceLoaded:()=>true,getBounds:()=>({contains:()=>true}),
 getSource:(id:string)=>sources.get(id),addSource(id:string,source:any){sources.set(id,{...source,getClusterExpansionZoom:(_id:number,callback:(error:Error|null,zoom?:number)=>void)=>{void expansion.then(zoom=>callback(null,zoom),error=>callback(error));}});},removeSource:(id:string)=>sources.delete(id),
 getLayer:(id:string)=>layers.has(id),addLayer:(layer:any)=>layers.add(layer.id),removeLayer:(id:string)=>layers.delete(id),
 querySourceFeatures:()=>features,easeTo:(options:any)=>moves.push(options),
 on(name:string,handler:(event?:any)=>void){if(!events.has(name))events.set(name,new Set());events.get(name)!.add(handler);},
 off:(name:string,handler:(event?:any)=>void)=>events.get(name)?.delete(handler),
};
const pins:{element:Element;removed:boolean;position:any;setLngLat(value:any):any;addTo():any;remove():void}[]=[];
const marker=(element:HTMLElement)=>{
 const pin={element:element as any as Element,removed:false,position:null as any,setLngLat(value:any){this.position=value;return this;},addTo(){return this;},remove(){this.removed=true;}};
 pins.push(pin);return pin as any;
};
const fire=(name:string,event:any={})=>events.get(name)?.forEach(handler=>handler(event));
const click=(pin:typeof pins[number])=>pin.element.listeners.click({stopPropagation(){}});
try{
 const dispose=mountStopClusters(map as any,places,marker,place=>{selected=place;},message=>errors.push(message));
 assert.equal(pins.length,1,'Duplicate features from adjacent tiles create one cluster pin');
 assert.equal(pins[0].element.textContent,'2');assert.match(pins[0].element.labels['aria-label'],/Zoom in.*2/);
 click(pins[0]);await Promise.resolve();assert.equal(moves[0].zoom,16);
 features=[feature({index:0}),feature({index:1})];fire('moveend');
 assert.equal(pins[0].removed,true);assert.equal(pins.length,3,'Zoomed-in places retain individual icons');
 click(pins[1]);assert.equal(selected,places[0]);assert.match(pins[1].element.innerHTML,/svg/);
 sources.clear();layers.clear();fire('style.load');assert.equal(sources.size,1);assert.equal(layers.size,1);
 assert.ok(pins[1].removed&&pins[2].removed,'Style changes replace the previous pins');
 features=[cluster];fire('sourcedata',{sourceId:'retki-search-places'});
 let resolve!:(zoom:number)=>void;expansion=new Promise(done=>{resolve=done;});
 const before=moves.length;click(pins.at(-1)!);dispose();resolve(18);await Promise.resolve();
 assert.equal(moves.length,before,'Late cluster expansion cannot move the map after disposal');
 assert.equal(sources.size,0);assert.equal(layers.size,0);assert.ok(pins.every(pin=>pin.removed));
 assert.ok([...events.values()].every(handlers=>handlers.size===0),'Every map listener is removed');
 features=[cluster];expansion=Promise.reject(new Error('Worker unavailable'));
 const cleanup=mountStopClusters(map as any,places,marker,()=>{},message=>errors.push(message));
 click(pins.at(-1)!);await Promise.resolve();await Promise.resolve();assert.match(errors.at(-1)!,/Worker unavailable/);cleanup();
 styleReady=false;expansion=Promise.resolve(16);
 const lateMount=mountStopClusters(map as any,places,marker,()=>{},()=>{});
 assert.equal(sources.size,0,'Wait while the style has loading sources');
 styleReady=true;fire('idle');
 assert.equal(sources.size,1,'Install after existing sources load, without needing a new style.load');
 const readyPins=pins.length;fire('idle');assert.equal(pins.length,readyPins,'Idle does not recreate installed pins');
 lateMount();assert.ok([...events.values()].every(handlers=>handlers.size===0));
 console.log('PASS: café clusters expand, deduplicate tiles, retain individual popups, survive styles, cancel late work and clean up.');
}finally{globalThis.document=originalDocument;globalThis.window=originalWindow;}
