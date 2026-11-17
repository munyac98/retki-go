import {PaceSectionPicker} from '../web/mapper/PaceSectionPicker';
import assert from 'node:assert/strict';
import {createPaceTrack,createPacePlayback,paceSeconds,paceTime,defaultPaceRiders} from '../web/mapper/pace-comparison';
import {createPaceMarkers} from '../web/mapper/pace-markers';
import {PlaybackButtons} from '../web/mapper/PlaybackButtons';
import {PaceRiderAppearance} from '../web/mapper/PaceRiderAppearance';
import {PaceComparison} from '../web/mapper/PaceComparison';
import {HookHarness,nodes,text} from './mapper-hooks-harness';
const originalRequest=globalThis.requestAnimationFrame,originalCancel=globalThis.cancelAnimationFrame,originalWindow=globalThis.window,originalDocument=globalThis.document;
const frames=new Map<number,FrameRequestCallback>();let next=0;
globalThis.requestAnimationFrame=callback=>{frames.set(++next,callback);return next;};globalThis.cancelAnimationFrame=id=>{frames.delete(id);};
const tick=(time:number)=>{const work=[...frames.values()];frames.clear();work.forEach(callback=>callback(time));};
const points=[{lng:0,lat:0},{lng:.001,lat:0},{lng:.1,lat:0}];
const track=createPaceTrack(points),riders=[{...defaultPaceRiders[0],speedKph:20},{...defaultPaceRiders[1],speedKph:40}];
try{
 assert.equal(paceSeconds(1000,20),180);assert.equal(paceTime(180),'3:00');assert.equal(paceTime(3660),'1 h 1 min');
 assert.ok(Math.abs(track.at(track.total/2).lng-.05)<1e-9,'Position is distance-based, not point-based');
 const crossing=createPaceTrack([{lng:179,lat:0},{lng:-179,lat:0}]);assert.equal(Math.abs(crossing.at(crossing.total/2).lng),180);assert.deepEqual(crossing.bounds(0,crossing.total),[[179,0],[181,0]]);
 assert.ok(Math.abs(track.bounds(0,track.total)[1][0]-.1)<1e-9);
 let positions:any[]=[],elapsed=0,playing=false;
 const player=createPacePlayback(track,riders,0,track.total,(value,time)=>{positions=[...value];elapsed=time;},value=>{playing=value;});
 player.play();player.play();assert.equal(frames.size,1);tick(0);tick(7500);
 assert.ok(Math.abs(positions[0].distanceM/track.total-.25)<1e-9);assert.ok(Math.abs(positions[1].distanceM/track.total-.5)<1e-9,'Twice the speed means twice the distance on the same clock');
 player.pause();const paused=elapsed;assert.equal(frames.size,0);player.play();tick(500000);assert.equal(elapsed,paused,'Hidden/paused time does not advance riders');
 tick(507500);assert.equal(positions[1].finished,true);assert.equal(positions[0].finished,false,'Fast riders wait at the finish');
 tick(522500);assert.equal(playing,false);assert.ok(positions.every(value=>value.finished));assert.equal(frames.size,0,'A race ends after the slowest rider finishes');
 player.play();assert.equal(elapsed,0,'Playing a finished race restarts it');player.destroy();assert.equal(frames.size,0);
 const looping=createPacePlayback(track,riders,0,track.total,(value,time)=>{positions=[...value];elapsed=time;},value=>{playing=value;});
 looping.setRepeat('loop');looping.play();tick(0);tick(30000);assert.equal(playing,true);assert.equal(elapsed,0);assert.ok(positions.every(value=>value.distanceM===0),'Every rider restarts on the same loop clock');
 tick(45000);assert.equal(positions[1].finished,true);assert.equal(positions[0].finished,false);
 looping.setRepeat('once');tick(60000);assert.equal(playing,false);assert.ok(positions.every(value=>value.finished));assert.equal(frames.size,0);looping.destroy();
 const split=createPacePlayback(track,riders,track.total/4,track.total/2,(value)=>{positions=[...value];},()=>{});split.play();assert.ok(Math.abs(positions[0].point.lng-.025)<1e-9);tick(0);tick(30000);assert.ok(Math.abs(positions[0].point.lng-.05)<1e-9);split.destroy();
 for(const empty of [[],[{lng:0,lat:0}],[{lng:0,lat:0},{lng:0,lat:0}]]){
  const invalid=createPacePlayback(createPaceTrack(empty),riders,0,0,()=>assert.fail('Empty geometry cannot draw'),()=>{});assert.equal(invalid.available,false);invalid.play();assert.equal(frames.size,0);invalid.destroy();
 }
 const invalid=createPacePlayback(track,[{...riders[0],speedKph:NaN}],0,track.total,()=>assert.fail('Invalid speeds cannot play'),()=>{});assert.equal(invalid.available,false);invalid.play();assert.equal(frames.size,0);
 // Public and builder use the same local editor: invalid drafts remain typable.
 const media=Object.assign(new EventTarget(),{matches:false});
 const page=Object.assign(new EventTarget(),{hidden:false});
 globalThis.window={matchMedia:()=>media} as any;globalThis.document=page as any;
 let enabled=true;
 const h=new HookHarness(()=>PaceComparison({points,getMap:()=>null,enabled}));h.flush();
 nodes(h.value).find(node=>node.type==='details').props.onToggle({currentTarget:{open:true}});h.flush();
 const appearance=()=>nodes(h.value).find(node=>node.type===PaceRiderAppearance);assert.equal(appearance().props.size,24);appearance().props.onSize(40);h.flush();assert.equal(appearance().props.size,40);
 assert.equal(nodes(h.value).find(node=>node.props?.['aria-label']==='Rider 3 name').props.value,'Heavy hitter');assert.match(text(h.value),/Estimated moving times/);
 const speed=()=>nodes(h.value).find(node=>node.props?.['aria-label']==='Rider 1 speed');
 speed().props.onChange({target:{value:''}});h.flush();assert.equal(speed().props.value,'');assert.match(text(h.value),/speed from 5 to 80/);
 assert.ok(nodes(h.value).find(node=>node.type===PlaybackButtons).props.disabled);
 speed().props.onChange({target:{value:'27.5'}});h.flush();assert.equal(speed().props.value,'27.5');
 assert.match(text(h.value),/km\/h/);
 nodes(h.value).find(node=>node.type==='button'&&text(node)==='Add rider').props.onClick();h.flush();assert.ok(nodes(h.value).some(node=>node.props?.['aria-label']==='Rider 4 name'));
 const name=nodes(h.value).find(node=>node.props?.['aria-label']==='Rider 1 name');name.props.onChange({target:{value:'<img src=x onerror=alert(1)>'}});h.flush();
 assert.equal(nodes(h.value).some(node=>node.props?.dangerouslySetInnerHTML?.__html.includes('onerror')),false,'User names never become HTML');
 const add=nodes(h.value).find(node=>node.type==='button'&&text(node)==='Add rider');for(let i=0;i<6;i++)add.props.onClick();h.flush();
 assert.equal(nodes(h.value).filter(node=>/^Rider \d+ name$/.test(node.props?.['aria-label']??'')).length,6,'Repeated clicks cannot exceed six riders');
 for(const remove of nodes(h.value).filter(node=>/^Remove rider/.test(node.props?.['aria-label']??'')))remove.props.onClick();h.flush();
 assert.equal(nodes(h.value).filter(node=>/^Rider \d+ name$/.test(node.props?.['aria-label']??'')).length,2,'Repeated removals keep two comparison riders');
 enabled=false;h.render();assert.equal(h.value,null,'Public opt-out hides comparison controls');assert.equal(frames.size,0);enabled=true;h.render();assert.equal(nodes(h.value).filter(node=>/^Rider \d+ name$/.test(node.props?.['aria-label']??'')).length,2,'Opt-out preserves local rider settings');
 media.matches=true;media.dispatchEvent(new Event('change'));h.flush();assert.match(text(h.value),/Reduced motion/);h.dispose();assert.equal(frames.size,0);
 const options=[{id:'all',name:'Whole route',start:0,end:1},{id:'km:0',name:'0.0–5.0 km',start:0,end:.4},{id:'km:5000',name:'5.0–10.0 km',start:.4,end:.8},{id:'km:10000',name:'10.0–12.5 km',start:.8,end:1}];
 let selected=options[0];
 const picker=()=>PaceSectionPicker({options,selected,onChange:id=>{selected=options.find(option=>option.id===id)!;}});
 assert.equal(nodes(picker()).filter(node=>node.type==='select').length,0,'Distance sections never become an unbounded native menu');
 nodes(picker()).find(node=>node.type==='button'&&text(node)==='5 km sections')!.props.onClick();
 assert.equal(selected.id,'km:0');assert.equal(nodes(picker()).find(node=>node.props?.['aria-label']==='Previous comparison section')!.props.disabled,true);
 nodes(picker()).find(node=>node.props?.['aria-label']==='Next comparison section')!.props.onClick();assert.equal(selected.id,'km:5000');
 nodes(picker()).find(node=>node.type==='input')!.props.onChange({target:{value:'2'}});assert.equal(selected.id,'km:10000');assert.match(text(picker()),/10.0–12.5 km/);
 assert.equal(nodes(picker()).find(node=>node.props?.['aria-label']==='Next comparison section')!.props.disabled,true);
 nodes(picker()).find(node=>node.type==='button'&&text(node)==='Whole route')!.props.onClick();assert.equal(selected.id,'all');
 class Element {
  className='';textContent='';title='';innerHTML='';children:Element[]=[];
  properties:Record<string,string>={};style={setProperty:(key:string,value:string)=>{this.properties[key]=value;},transform:''};classList={toggle(){}};
  append(...children:Element[]){this.children.push(...children);}
  replaceChildren(...children:Element[]){this.children=children;}
 }
 globalThis.document={createElement:()=>new Element()} as any;
 const elements:Element[]=[],markers:any[]=[];
 const pins=createPaceMarkers({project:([lng,lat]:number[])=>({x:lng,y:lat})} as any,[{...riders[0],name:'<img onerror=alert(1)>'},riders[1]],element=>{
  elements.push(element as any);const marker={removed:false,position:null as any,setLngLat(value:any){this.position=value;return this;},addTo(){return this;},remove(){this.removed=true;return this;}};markers.push(marker);return marker as any;
 },true);
 assert.equal(elements[0].children[0].textContent,'<img onerror=alert(1)> · 20 km/h');
 assert.equal(elements[0].children[0].innerHTML,'','Rider names never become HTML');
 pins.resize({[riders[0].id]:40});assert.equal(elements[0].properties['--rider-size'],'40px');assert.equal(elements[1].properties['--rider-size'],'24px','Other riders retain their size');
 pins.resize({[riders[0].id]:16,[riders[1].id]:48});assert.equal(elements[0].properties['--rider-size'],'16px');assert.equal(elements[1].properties['--rider-size'],'48px');
 pins.show(riders.map(rider=>({id:rider.id,point:{lng:1,lat:2},distanceM:0,finished:false})));
 assert.equal(markers.length,2);assert.deepEqual(markers[0].position,[1,2]);
 const face={url:'blob:face',stillURL:'blob:still',size:24,offset:0,circle:true,flip:false};
 pins.images({[riders[0].id]:face});assert.equal((elements[0].children[1].children[0] as any).src,'blob:still','Reduced motion uses the uploaded still frame');assert.equal(elements[0].children[1].children[0].className,'is-circle');
 assert.ok(elements[1].children[1].innerHTML.includes('dog'),'One rider’s upload cannot replace another animal');
 const position=markers[0].position;pins.images({});assert.equal(markers[0].position,position,'Changing artwork preserves the map position');assert.ok(elements[0].children[1].innerHTML.includes('cat'));
 pins.destroy();assert.ok(markers.every(marker=>marker.removed),'Closing/unmounting removes every marker');
 // Map gestures and page scrolling must not pause a spectator race.
 media.matches=false;page.hidden=false;
 const events=new Map<string,Set<()=>void>>();
 const raceMap={project:([lng,lat]:number[])=>({x:lng,y:lat}),fitBounds(){},on(name:string,callback:()=>void){if(!events.has(name))events.set(name,new Set());events.get(name)!.add(callback);},off(name:string,callback:()=>void){events.get(name)?.delete(callback);}};
 globalThis.document=Object.assign(page,{createElement:()=>new Element()}) as any;
 globalThis.window={matchMedia:()=>media,mapboxgl:{Marker:class{setLngLat(){return this;}addTo(){return this;}remove(){return this;}}}} as any;
 const race=new HookHarness(()=>PaceComparison({points,getMap:()=>raceMap as any}));race.flush();
 nodes(race.value).find(node=>node.type==='details').props.onToggle({currentTarget:{open:true}});race.flush();
 nodes(race.value).find(node=>node.type===PlaybackButtons).props.onPlayPause();race.flush();tick(0);tick(1000);
 events.get('dragstart')?.forEach(callback=>callback());events.get('zoomstart')?.forEach(callback=>callback());page.dispatchEvent(new Event('scroll'));race.flush();
 assert.equal(nodes(race.value).find(node=>node.type===PlaybackButtons).props.playing,true,'Panning, zooming and scrolling keep the race running');assert.equal(frames.size,1);
 page.hidden=true;page.dispatchEvent(new Event('visibilitychange'));race.flush();assert.equal(frames.size,0,'Leaving the tab still pauses playback');race.dispose();
 console.log('PASS: pace riders share time, separate by speed, finish independently, resume safely, compare splits, cross the antimeridian, and validate local edits.');
}finally{globalThis.requestAnimationFrame=originalRequest;globalThis.cancelAnimationFrame=originalCancel;globalThis.window=originalWindow;globalThis.document=originalDocument;}
