import assert from 'node:assert/strict';
import {HookHarness,nodes} from './mapper-hooks-harness';
import {MemeMode,type PlaybackControls} from '../web/mapper/MemeMode';
const originalWindow=globalThis.window,originalDocument=globalThis.document,originalStorage=globalThis.localStorage,originalRequest=globalThis.requestAnimationFrame,originalCancel=globalThis.cancelAnimationFrame;
const browser=new EventTarget(),page=Object.assign(new EventTarget(),{hidden:false});
globalThis.window=browser as any;globalThis.document=page as any;globalThis.localStorage={getItem:()=>null} as any;
let next=0;const frames=new Set<number>();
globalThis.requestAnimationFrame=()=>{frames.add(++next);return next;};globalThis.cancelAnimationFrame=id=>{frames.delete(id);};
let controls:PlaybackControls|null=null,playing=false;let points=[{lng:0,lat:0},{lng:1,lat:0}];
const props={onPoint(){},onPlaying(value:boolean){playing=value;},getMap:()=>null,onControls(value:PlaybackControls|null){controls=value;}};
const harness=new HookHarness(()=>MemeMode({...props,points}));
const play=()=>nodes(harness.value).find(node=>node.type==='button'&&node.props['aria-pressed']!==undefined);
try{
 harness.flush();assert.ok(controls);play().props.onClick();harness.flush();assert.equal(playing,true);assert.equal(frames.size,1);
 controls!.pause();harness.flush();assert.equal(playing,false);assert.equal(frames.size,0,'Public variant changes can pause playback before fitting a new route');
 play().props.onClick();harness.flush();points=[{lng:2,lat:0},{lng:3,lat:0}];harness.render();assert.equal(playing,false);assert.equal(frames.size,0,'Replacing public geometry cancels the old animation');
 play().props.onClick();harness.flush();page.hidden=true;page.dispatchEvent(new Event('visibilitychange'));harness.flush();assert.equal(playing,false);
 page.hidden=false;play().props.onClick();harness.flush();harness.dispose();assert.equal(controls,null);assert.equal(frames.size,0);assert.equal(playing,false);
 console.log('PASS: shared playback exposes synchronous pause, resets with public geometry, pauses hidden pages and unregisters controls on unmount.');
}finally{harness.dispose();globalThis.window=originalWindow;globalThis.document=originalDocument;globalThis.localStorage=originalStorage;globalThis.requestAnimationFrame=originalRequest;globalThis.cancelAnimationFrame=originalCancel;}
