import assert from 'node:assert/strict';
import {keepStopPopupVisible} from '../web/mapper/stop-popup';

const rect=(left:number,top:number,width:number,height:number)=>({left,top,width,height,right:left+width,bottom:top+height});
let bounds=rect(0,0,1200,700), panel=rect(20,20,384,600), tools=rect(600,20,500,48), navigation=rect(1140,80,40,128);
let card=rect(770,-90,286,460);
const content={style:{} as Record<string,string>};
const element=(read:()=>ReturnType<typeof rect>)=>({getBoundingClientRect:read});
const container={...element(()=>bounds),ownerDocument:{querySelector:(selector:string)=>selector==='.editor-panel'?element(()=>panel):element(()=>tools)},querySelector:()=>element(()=>navigation)};
const pans:number[][]=[];
const map={getContainer:()=>container,panBy:([dx,dy]:number[])=>{pans.push([dx,dy]);card=rect(card.left-dx,card.top-dy,card.width,card.height);}};
let refreshes=0;
const popup={setOffset:(offset:number)=>{assert.equal(offset,18);refreshes++;card=rect(card.left,card.top,Math.min(card.width,Number.parseFloat(content.style.maxWidth)+2),Math.min(card.height,Number.parseFloat(content.style.maxHeight)+12));},getElement:()=>element(()=>card)};
const originalResize=globalThis.ResizeObserver, originalFrame=globalThis.requestAnimationFrame, originalCancel=globalThis.cancelAnimationFrame;
let resize!:()=>void,disconnected=false,nextFrame=0;
const frames=new Map<number,FrameRequestCallback>();
(globalThis as any).ResizeObserver=class {constructor(callback:()=>void){resize=callback;}observe(){}disconnect(){disconnected=true;}};
globalThis.requestAnimationFrame=callback=>{frames.set(++nextFrame,callback);return nextFrame;};
globalThis.cancelAnimationFrame=id=>{frames.delete(id);};
const flush=()=>{const callbacks=[...frames.values()];frames.clear();callbacks.forEach(callback=>callback(0));};
try {
 const stop=keepStopPopupVisible(map,popup,content as unknown as HTMLElement);
 flush();
 assert.equal(card.top,80,'Popup clears the toolbar and map top');
 assert.equal(pans.length,1);
 card=rect(200,-100,286,620);resize();flush();
 assert.equal(card.left,416,'Popup clears the sidebar');
 assert.equal(card.top,80,'Expanded business hours stay below controls');
 assert.ok(card.bottom<=672);
 const settled=pans.length;resize();flush();
 assert.equal(pans.length,settled,'A fitting popup must not keep moving the map');
 // A mobile drawer occupies the bottom, rather than the left edge.
 bounds=rect(0,0,390,680);panel=rect(10,360,370,300);tools=rect(20,12,270,40);navigation=rect(340,60,40,128);
 card=rect(-20,-100,286,500);resize();flush();
 assert.equal(card.left,12);assert.equal(card.top,64);
 assert.ok(card.bottom<=348,'Popup fits above the mobile drawer');
 assert.equal(content.style.maxHeight,'266px','Tall content gets a bounded scroll area');
 assert.ok(refreshes>=4);
 resize();stop();
 assert.equal(disconnected,true);assert.equal(frames.size,0,'Closing cancels pending layout work');
 console.log('PASS: place popups fit expanded hours, sidebars, toolbars and mobile drawers without repeated map movement; cleanup cancels observers.');
} finally {globalThis.ResizeObserver=originalResize;globalThis.requestAnimationFrame=originalFrame;globalThis.cancelAnimationFrame=originalCancel;}
