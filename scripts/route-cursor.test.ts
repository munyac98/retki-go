import assert from 'node:assert/strict';
import {createRouteCursor,cursorArtwork,cursorChoices,readCursorChoice,setCursorChoice,subscribeCursorChoice} from '../web/mapper/route-cursor';

const originalWindow=globalThis.window,originalDocument=globalThis.document,originalStorage=globalThis.localStorage;

const mediaListeners=new Set<()=>void>();
const media={matches:false,addEventListener:(_type:string,listener:()=>void)=>mediaListeners.add(listener),removeEventListener:(_type:string,listener:()=>void)=>mediaListeners.delete(listener)};
const browser=Object.assign(new EventTarget(),{matchMedia:()=>media});
const elements:any[]=[];
globalThis.window=browser as any;
globalThis.document={createElement:()=>{const element={className:'',innerHTML:'',setAttribute(){},style:{values:{} as Record<string,string>,setProperty(key:string,value:string){this.values[key]=value;}}};elements.push(element);return element;}} as any;
globalThis.localStorage={getItem:()=>assert.fail('Route presentation must not read browser preferences'),setItem:()=>assert.fail('Route presentation must not write browser preferences')} as any;
try {
 assert.equal(readCursorChoice(),'dot','Unsaved routes start with the standard marker');
 let notifications=0;const unsubscribe=subscribeCursorChoice(()=>notifications++);
 setCursorChoice('panda');assert.equal(readCursorChoice(),'panda');assert.equal(notifications,1);
 const storage=new Event('storage');Object.assign(storage,{key:'retki.route-cursor',newValue:'duck'});browser.dispatchEvent(storage);
 assert.equal(readCursorChoice(),'panda','Another tab cannot override this route’s creator settings');assert.equal(notifications,1);
 setCursorChoice('duck');assert.equal(notifications,2);
 unsubscribe();
 let creates=0,adds=0,removes=0;let position:unknown;
 const marker={setLngLat(value:unknown){position=value;return this;},addTo(){adds++;return this;},remove(){removes++;return this;}};
 const cursor=createRouteCursor({project:([lng,lat]:number[])=>({x:lng*1000,y:lat*1000})} as any,()=>{creates++;return marker as any;});
 const element=elements.at(-1);
 assert.match(element.innerHTML,/duck-walk.gif/);assert.equal(creates,0);
 cursor.show({lng:1,lat:2});cursor.show({lng:1.1,lat:2});assert.equal(creates,1);assert.equal(adds,1);assert.deepEqual(position,[1.1,2]);
 cursor.show({lng:1,lat:2});assert.equal(element.style.values['--cursor-facing'],'-1');
 cursor.show({lng:1.0005,lat:2});assert.equal(element.style.values['--cursor-facing'],'-1');
 cursor.show({lng:1.003,lat:2});assert.equal(element.style.values['--cursor-facing'],'1','Small playback steps accumulate until direction is clear');
 setCursorChoice('panda');assert.match(element.innerHTML,/panda-walk.gif/);assert.equal(element.className.includes('route-profile-marker'),false,'Animals replace the green dot');assert.equal(creates,1,'Changing characters must reuse the marker');
 media.matches=true;mediaListeners.forEach(listener=>listener());assert.match(element.innerHTML,/panda.png/);assert.doesNotMatch(element.innerHTML,/walk.gif/);
 setCursorChoice('snail');assert.match(element.innerHTML,/snail.png/);assert.doesNotMatch(element.innerHTML,/\.gif/);
 cursor.show(null);assert.equal(removes,1);cursor.show({lng:2,lat:2});assert.equal(adds,2);assert.equal(creates,1);
 cursor.destroy();assert.equal(mediaListeners.size,0);const last=element.innerHTML;
 setCursorChoice('dot');assert.equal(element.innerHTML,last,'Destroyed cursors must unsubscribe');
 cursor.show({lng:3,lat:2});assert.equal(adds,2);
 globalThis.localStorage={getItem:()=>{throw Error('Unavailable');},setItem:()=>{throw Error('Unavailable');}} as any;
 setCursorChoice('duck');assert.equal(readCursorChoice(),'duck','Selection works in memory without browser storage');
 for(const choice of cursorChoices){if(choice.id==='dot'||choice.id==='cat')continue;assert.match(cursorArtwork(choice.id,true),new RegExp(choice.id+'-walk.gif'));assert.match(cursorArtwork(choice.id,false),new RegExp(choice.id+'.png'));}
 assert.equal(cursorChoices.some(choice=>(choice.id as string)==='cyclist'),false);
 assert.match(cursorArtwork('cat',true),/cat-walk.svg/);assert.match(cursorArtwork('cat',false),/cat.svg/);
 setCursorChoice('cat');assert.equal(readCursorChoice(),'cat');setCursorChoice('dot');
 assert.match(cursorArtwork('snail',true),/snail-walk.gif/);
 console.log('PASS: route cursors isolate tabs, follow creator settings and travel direction, respect reduced motion, reuse markers and clean up.');
}finally{setCursorChoice('dot');globalThis.window=originalWindow;globalThis.document=originalDocument;globalThis.localStorage=originalStorage;}
