import assert from 'node:assert/strict';
import {renderElevationProfile} from '../web/mapper/visuals/elevation-profile';
import {analyzeElevation} from '../web/mapper/visuals/elevation-analysis';
import {elevationRangeCoordinates} from '../web/mapper/elevation-range';

// Only the DOM operations used by the profile; pointer events exercise its actual handlers.
class Element {
 children:any[]=[];attributes:Record<string,string>={};listeners:Record<string,Function>={};style={};
 classList={toggle() {}};clientWidth=800;clientHeight=180;offsetWidth=100;offsetHeight=30;captured=false;
 constructor(readonly tagName:string){}
 setAttribute(key:string,value:string){this.attributes[key]=value;}
 append(...items:any[]){this.children.push(...items);}
 replaceChildren(...items:any[]){this.children=items;}
 addEventListener(type:string,handler:Function){this.listeners[type]=handler;}
 removeEventListener(type:string){delete this.listeners[type];}
 getBoundingClientRect(){return {left:0,top:0,width:800,height:180};}
 setPointerCapture(){this.captured=true;}
 hasPointerCapture(){return this.captured;}
 releasePointerCapture(){this.captured=false;}
}
const originalDocument=globalThis.document,originalObserver=globalThis.ResizeObserver;
(globalThis as any).document={createElement:(tag:string)=>new Element(tag),createElementNS:(_ns:string,tag:string)=>new Element(tag),createTextNode:(value:string)=>value};
(globalThis as any).ResizeObserver=class {constructor(_callback:Function){}observe(){}disconnect(){}};
try{
 const container=new Element('div');
 const points=Array.from({length:17},(_,i)=>({lat:0,lng:i*.001,elevation:100+i}));
 const updates:{range:readonly[number,number]|null;fit:boolean}[]=[];
 const controls=renderElevationProfile(container as any,points,true,null,{onZoomRange:(range,fit)=>updates.push({range,fit})})!;
 const elements=(node:any):any[]=>node instanceof Element?[node,...node.children.flatMap(elements)]:[];
 const svg=elements(container).find(node=>node.tagName==='svg');
 const button=(label:string)=>elements(container).find(node=>node.attributes['aria-label']===label);
 const pointer=(x:number)=>({clientX:x,button:0,pointerId:1});
 const near=(actual:readonly[number,number]|null,start:number,end:number)=>{assert.ok(actual);assert.ok(Math.abs(actual[0]-start)<1e-6);assert.ok(Math.abs(actual[1]-end)<1e-6);};
 assert.equal(updates.at(-1)!.range,null);
 button('Zoom profile').listeners.click();
 svg.listeners.pointerdown(pointer(48+736*.2));
 svg.listeners.pointermove(pointer(48+736*.6));
 near(updates.at(-1)!.range,.2,.6);assert.equal(updates.at(-1)!.fit,false);
 svg.listeners.pointerup(pointer(48+736*.6));
 near(updates.at(-1)!.range,.2,.6);assert.equal(updates.at(-1)!.fit,true);
 const analysis=analyzeElevation(points)!;
 const highlighted=elevationRangeCoordinates(analysis,analysis.total*.2,analysis.total*.6);
 assert.ok(Math.abs(highlighted[0][0]-.0032)<1e-6);
 assert.ok(Math.abs(highlighted.at(-1)![0]-.0096)<1e-6);
 button('Zoom profile').listeners.click();
 svg.listeners.pointerdown(pointer(48+736*.25));svg.listeners.pointermove(pointer(48+736*.75));
 container.listeners.keydown({target:container,key:'Escape'});
 near(updates.at(-1)!.range,.2,.6);assert.equal(updates.at(-1)!.fit,false);
 button('Reset profile zoom').listeners.click();
 assert.equal(updates.at(-1)!.range,null);assert.equal(updates.at(-1)!.fit,true);
 controls.zoomTo(.1,.4);near(updates.at(-1)!.range,.1,.4);
 controls.destroy();assert.equal(updates.at(-1)!.range,null);
 console.log('PASS: profile zoom previews, committed ranges, map geometry clipping, cancel, reset and cleanup.');
 const steepPoints=Array.from({length:21},(_,i)=>({lat:0,lng:i*10/111195,elevation:100-i*1.2}));
 let warningClicks=0;
 const warningControls=renderElevationProfile(container as any,steepPoints,true,null,{onToggleSteepDrops:()=>warningClicks++})!;
 const warning=button('Inspect steep drops (1)');
 assert.ok(warning,'Short drops need a warning control even when there are no long descents');
 warning.listeners.click();assert.equal(warningClicks,1);
 assert.equal(warning.attributes['aria-pressed'],'false');
 warningControls.destroy();
 renderElevationProfile(container as any,points,true,null,{onToggleSteepDrops:()=>warningClicks++})!.destroy();
 assert.equal(button('Inspect steep drops (1)'),undefined,'A new route must not retain the old warning');
 console.log('PASS: short-drop warning opens its inspector and disappears when route geometry changes.');

}finally{globalThis.document=originalDocument;globalThis.ResizeObserver=originalObserver;}
