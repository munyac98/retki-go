import assert from 'node:assert/strict';
import {HookHarness,nodes} from './mapper-hooks-harness';
import {RouteMusic,type MusicControls} from '../web/mapper/RouteMusic';
const originalWindow=globalThis.window,originalDocument=globalThis.document;
let options:any,created=0,destroyed=0,paused=0;
let controls:MusicControls|null=null;const states:boolean[]=[];
const ready=(value:MusicControls|null)=>{controls=value;};const playing=(value:boolean)=>states.push(value);
class Player{
 constructor(_element:any,value:any){options=value;created++;queueMicrotask(()=>value.events.onReady({target:this}));}
 playVideo(){options.events.onStateChange({target:this,data:1});}
 pauseVideo(){paused++;}
 seekTo(){}
 getCurrentTime(){return 42;}
 destroy(){destroyed++;}
}
globalThis.window={YT:{Player},location:{origin:'https://retki.ca'}} as any;
globalThis.document={createElement:()=>({})} as any;
const harness=new HookHarness(()=>RouteMusic({onReady:ready,onPlaying:playing}));
try{
 harness.flush();assert.equal(created,0,'Opening the controls must not contact YouTube');
 const video=nodes(harness.value).find(node=>node.props?.className==='route-music__video');video.props.ref.current={replaceChildren(){}};
 const inputs=()=>nodes(harness.value).filter(node=>node.type==='input');
 inputs()[0].props.onChange({target:{value:'https://youtu.be/dQw4w9WgXcQ'}});inputs()[1].props.onChange({target:{value:'30'}});harness.flush();
 const submit=()=>nodes(harness.value).find(node=>node.type==='form').props.onSubmit({preventDefault(){}});
 submit();harness.flush();await Promise.resolve();await Promise.resolve();harness.flush();
 assert.equal(created,1);assert.equal(options.host,'https://www.youtube-nocookie.com');assert.equal(options.playerVars.start,30);assert.equal(options.playerVars.end,60);assert.ok(controls);
 controls!.play();assert.equal(states.at(-1),true);assert.equal(controls!.time(),12);
 options.events.onAutoplayBlocked();harness.flush();assert.equal(states.at(-1),false);assert.ok(nodes(harness.value).some(node=>node.props?.role==='alert'));
 options.events.onStateChange({target:new Player(null,options),data:1});harness.flush();assert.equal(nodes(harness.value).some(node=>node.props?.role==='alert'),false);
 options.events.onError({data:150});harness.flush();assert.equal(controls,null);assert.equal(states.at(-1),false);assert.ok(nodes(harness.value).some(node=>node.props?.role==='alert'));
 submit();harness.flush();await Promise.resolve();await Promise.resolve();harness.flush();assert.equal(destroyed,1,'Reload destroys the old player');
 const stale=options.events;
 nodes(harness.value).find(node=>node.type==='button'&&node.props.children==='Remove music').props.onClick();harness.flush();
 assert.equal(controls,null);assert.equal(destroyed,2);const count=states.length;stale.onStateChange({target:new Player(null,options),data:1});assert.equal(states.length,count,'Removed player callbacks cannot restart the route');
 assert.equal(paused,0,'Ready and buffering events do not force video playback');
 let removedClip:unknown='unchanged';const beforeReopen=created;
 const reopened=new HookHarness(()=>RouteMusic({onReady:ready,onPlaying:playing,initialClip:{videoId:'dQw4w9WgXcQ',start:30,duration:30},onClipChange:value=>{removedClip=value;}}));
 reopened.flush();assert.equal(created,beforeReopen,'Reopening saved music does not contact YouTube before previewing');
 nodes(reopened.value).find(node=>node.type==='button'&&node.props.children==='Remove music').props.onClick();reopened.flush();
 assert.equal(removedClip,null,'Creators can remove a saved soundtrack without loading it first');
 assert.equal(nodes(reopened.value).some(node=>node.type==='button'&&node.props.children==='Remove music'),false);reopened.dispose();
 const publicMusic=new HookHarness(()=>RouteMusic({onReady:ready,onPlaying:playing,readOnly:true,initialClip:{videoId:'dQw4w9WgXcQ',start:30,duration:30}}));
 publicMusic.flush();assert.equal(nodes(publicMusic.value).filter(node=>['input','select','form','summary'].includes(node.type)).length,0,'Public soundtrack must not expose editing controls');publicMusic.dispose();
 console.log('PASS: music loads only on request, honors clip bounds, reports autoplay/embedding failures, clears recovered errors, destroys replaced players and ignores stale callbacks.');
}finally{harness.dispose();globalThis.window=originalWindow;globalThis.document=originalDocument;}
