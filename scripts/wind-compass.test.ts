import assert from 'node:assert/strict';
import {summarizeWind} from '../web/mapper/ride-plan';
import {mountWindCompass} from '../web/mapper/wind-compass';

const wind=(degrees:number,speed=12)=>({windFromDegrees:degrees,windSpeedKph:speed});
const north=summarizeWind([wind(350),wind(10)]);
assert.ok(north.fromDegrees!==null && Math.min(north.fromDegrees,360-north.fromDegrees)<1e-6);
assert.equal(north.label,'Wind from N');
assert.equal(summarizeWind([wind(0),wind(180)]).label,'Variable wind');
assert.equal(summarizeWind([wind(0),wind(180)]).fromDegrees,null);
assert.equal(summarizeWind([wind(90,0),wind(270,0)]).label,'Calm wind');
const prevailing=summarizeWind([wind(90,20),wind(270,2)]);
assert.equal(prevailing.label,'Wind from E');assert.equal(prevailing.speedLabel,'2–20 km/h');

class Element {
 className='';textContent='';innerHTML='';removed=false;
 children:Element[]=[];attributes:Record<string,string>={};style={transform:'',display:''};classList={add() {}};
 append(...items:Element[]){this.children.push(...items);}
 setAttribute(key:string,value:string){this.attributes[key]=value;}
 addEventListener(){} remove(){this.removed=true;}
}
const originalDocument=globalThis.document;
(globalThis as any).document={createElement:()=>new Element(),createElementNS:()=>new Element()};
try {
 let bearing=0,element!:Element,rotate:(()=>void)|undefined,added=0,removed=0;
 const map={getBearing:()=>bearing,on(_event:string,listener:()=>void){rotate=listener;},off(_event:string,listener:()=>void){assert.equal(listener,rotate);rotate=undefined;},
  addControl(control:any,position:string){assert.equal(position,'top-right');added++;element=control.onAdd();},
  removeControl(control:any){removed++;control.onRemove();},
 };
 const dispose=mountWindCompass(map,[wind(90)]);
 assert.equal(added,1);assert.equal(element.className,'mapboxgl-ctrl retki-wind-compass');
 assert.equal(element.attributes['aria-label'],'Wind from E, 12 km/h');
 const [dial,text]=element.children;
 assert.equal(text.children[0].textContent,'Wind from E');assert.equal(text.children[1].textContent,'12 km/h');
 assert.equal(dial.children[1].style.transform,'rotate(90deg)');
 bearing=90;rotate!();
 assert.equal(dial.children[1].style.transform,'rotate(0deg)','Source bearing follows map rotation');
 assert.match(dial.children[0].style.transform,/rotate\(-90deg\)/,'North indicator also follows map rotation');
 dispose();assert.equal(removed,1);assert.equal(element.removed,true);assert.equal(rotate,undefined);
 const disposeVariable=mountWindCompass(map,[wind(0),wind(180)]);
 assert.equal(element.children[0].children[1].style.display,'none','Opposing forecasts must not invent a directional needle');
 disposeVariable();
 console.log('PASS: one wind compass, north wraparound, variable/calm wind, speed ranges, map rotation and control cleanup.');
} finally {globalThis.document=originalDocument;}
