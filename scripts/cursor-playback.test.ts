import assert from 'node:assert/strict';
import {createCursorPlayback} from '../web/mapper/cursor-playback';
const originalRequest=globalThis.requestAnimationFrame,originalCancel=globalThis.cancelAnimationFrame;
const frames=new Map<number,FrameRequestCallback>();let next=0;
globalThis.requestAnimationFrame=callback=>{frames.set(++next,callback);return next;};
globalThis.cancelAnimationFrame=id=>{frames.delete(id);};
const tick=(time:number)=>{const queued=[...frames.values()];frames.clear();for(const callback of queued)callback(time);};
try{
 let point:{lng:number;lat:number}|null=null;const states:boolean[]=[];
 const player=createCursorPlayback([{lng:0,lat:0},{lng:.001,lat:0},{lng:1,lat:0}],value=>{point=value;},value=>states.push(value));
 assert.equal(player.available,true);player.play();player.play();assert.equal(frames.size,1,'Duplicate play clicks cannot schedule concurrent loops');
 tick(0);tick(30000);assert.ok(Math.abs(point!.lng-.5)<.00001,'Playback advances by distance, not point count');
 player.pause();assert.equal(frames.size,0);const paused=point;tick(90000);assert.equal(point,paused);
 player.play();tick(90000);assert.equal(point!.lng,paused!.lng,'Resuming must not include paused time');
 tick(120000);assert.ok(Math.abs(point!.lng)<.00001,'A full lap loops to the beginning');
 tick(135000);player.restart();assert.equal(point!.lng,0);assert.equal(frames.size,1);
 tick(140000);tick(155000);assert.ok(Math.abs(point!.lng-.25)<.00001,'Restart resets the playback clock');
 player.destroy();assert.equal(frames.size,0);assert.equal(point,null);player.play();assert.equal(frames.size,0);assert.deepEqual(states,[true,false,true,false]);
 for(const points of [[],[{lng:0,lat:0}],[{lng:0,lat:0},{lng:0,lat:0}]]){
  const empty=createCursorPlayback(points,()=>assert.fail('Empty geometry must not render'),()=>assert.fail('Empty geometry must not play'));
  assert.equal(empty.available,false);empty.play();empty.restart();assert.equal(frames.size,0);
 }
 const crossing=createCursorPlayback([{lng:179,lat:0},{lng:-179,lat:0}],value=>{point=value;},()=>{});
 crossing.play();tick(0);tick(30000);assert.equal(point!.lng,180,'Interpolate across the antimeridian without travelling around the world');crossing.destroy();
 const fast=createCursorPlayback([{lng:0,lat:0},{lng:1,lat:0}],value=>{point=value;},()=>{});
 fast.setSpeed(2);fast.play();tick(0);tick(15000);assert.ok(Math.abs(point!.lng-.5)<.00001);
 fast.setSpeed(4);tick(22500);assert.ok(Math.abs(point!.lng)<.00001,'Changing speed keeps the current position and applies immediately');
 fast.setSpeed(NaN);fast.setSpeed(0);fast.setSpeed(100);tick(30000);assert.ok(Math.abs(point!.lng-.5)<.00001,'Invalid speed cannot corrupt playback');fast.destroy();
 let oncePoint:{lng:number;lat:number}|null=null,oncePlaying=false;
 const once=createCursorPlayback([{lng:0,lat:0},{lng:1,lat:0}],value=>{oncePoint=value;},value=>{oncePlaying=value;});
 once.setRepeat('once');once.play();tick(0);tick(60000);
 assert.equal(oncePoint!.lng,1);assert.equal(oncePlaying,false);assert.equal(once.finished,true);assert.equal(frames.size,0,'One-shot playback stops exactly at the finish');
 once.play();assert.equal(oncePoint!.lng,0,'An explicit Play starts a completed one-shot again');
 tick(0);tick(30000);once.setRepeat('loop');tick(60000);assert.equal(oncePoint!.lng,0);assert.equal(oncePlaying,true);
 once.setRepeat('once');tick(120000);assert.equal(oncePoint!.lng,1);assert.equal(oncePlaying,false);once.destroy();
 console.log('PASS: animal playback follows distance, loops, pauses/resumes, restarts, rejects empty routes, and cancels frames on teardown.');
}finally{globalThis.requestAnimationFrame=originalRequest;globalThis.cancelAnimationFrame=originalCancel;}
