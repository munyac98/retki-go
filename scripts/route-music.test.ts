import assert from 'node:assert/strict';
import {youtubeVideoId,tappedTempo,beatZoom,shiftBeatOffset} from '../web/mapper/route-music';
import {createBeatCamera} from '../web/mapper/beat-camera';
for(const url of ['https://youtu.be/dQw4w9WgXcQ?t=42','https://www.youtube.com/watch?v=dQw4w9WgXcQ','https://m.youtube.com/shorts/dQw4w9WgXcQ','https://www.youtube.com/embed/dQw4w9WgXcQ'])assert.equal(youtubeVideoId(url),'dQw4w9WgXcQ');
for(const url of ['javascript:alert(1)','https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ','https://evil.test/youtu.be/dQw4w9WgXcQ','https://youtu.be/invalid','not a link'])assert.equal(youtubeVideoId(url),null);
assert.equal(tappedTempo([0,500,1000,1500]),120);assert.equal(tappedTempo([0]),null);assert.equal(tappedTempo([0,1]),null);assert.equal(tappedTempo([0,2000]),null);
assert.equal(beatZoom(0,120,.2),.4);assert.equal(beatZoom(.25,120,.2),0);assert.equal(beatZoom(.5,120,.2),.4);assert.equal(beatZoom(1,120,0),0);
assert.ok(beatZoom(.03,120,.2)>beatZoom(.1,120,.2),'Kick releases sharply after the beat');
assert.ok(beatZoom(.18,120,.2)<1e-9);assert.equal(beatZoom(-.25,120,.2),0);
for(const bpm of [40,128,240]){
 const period=60/bpm;
 assert.ok(Math.abs(beatZoom(period,bpm,.6)-1.2)<1e-9);
 assert.ok(beatZoom(period/2,bpm,.6)<1e-9);
 const earlier=shiftBeatOffset(0,-.025,bpm),later=shiftBeatOffset(0,.025,bpm);
 assert.ok(earlier>=0&&earlier<period);assert.ok(later>=0&&later<period);
 assert.ok(Math.abs(earlier-(period-.025))<1e-9);
 assert.ok(Math.abs(later-.025)<1e-9);
 const restored=shiftBeatOffset(earlier,.025,bpm);
 assert.ok(Math.min(restored,period-restored)<1e-9);
}
assert.equal(tappedTempo([0,468,936,1404]),128.2,'Tap tempo retains fractional BPM to reduce drift');
const originalWindow=globalThis.window,originalPerformance=globalThis.performance;
let now=0,interrupts=0,zoom=10,maximum=22;const mediaListeners=new Set<()=>void>();
const media={matches:false,addEventListener:(_type:string,listener:()=>void)=>mediaListeners.add(listener),removeEventListener:(_type:string,listener:()=>void)=>mediaListeners.delete(listener)};
globalThis.window={matchMedia:()=>media} as any;globalThis.performance={now:()=>now} as any;
const events=new Map<string,(event:any)=>void>(),moves:any[]=[];
const map={getCenter:()=>({lng:1,lat:2}),getZoom:()=>zoom,getMaxZoom:()=>maximum,getMinZoom:()=>0,getPitch:()=>0,getBearing:()=>0,jumpTo:(camera:any)=>moves.push(camera),on:(name:string,listener:any)=>events.set(name,listener),off:(name:string)=>events.delete(name)};
try{
 const camera=createBeatCamera(map as any,()=>interrupts++);
 camera.show({lng:3,lat:4},0,120,.2);assert.equal(moves.at(-1).zoom,10.4);assert.deepEqual(moves.at(-1).center,[3,4]);
 now=10;camera.show({lng:4,lat:4},.1,120,.2);assert.equal(moves.length,1,'Camera updates are bounded to 60 fps');
 now=100;camera.show({lng:4,lat:4},.25,120,.2);assert.equal(moves.at(-1).zoom,10,'Zoom returns to the same base instead of accumulating each frame');
 media.matches=true;mediaListeners.forEach(listener=>listener());assert.deepEqual(moves.at(-1).center,{lng:1,lat:2});
 const count=moves.length;now=200;camera.show({lng:5,lat:4},1,120,.2);assert.equal(moves.length,count,'Reduced motion prevents camera movement');
 media.matches=false;now=300;camera.show({lng:5,lat:4},1,120,.2);
 const beforeDrag=moves.length;events.get('movestart')!({originalEvent:{}});assert.equal(interrupts,1);assert.equal(moves.length,beforeDrag,'Dragging must not snap the user back to the original camera');
 now=400;camera.show({lng:5,lat:4},1,120,.2);camera.show({lng:5,lat:4},1,120,0);assert.equal(moves.at(-1).zoom,10,'Turning the intensity off restores the camera');
 now=500;zoom=17;camera.show({lng:5,lat:4},0,120,.2);assert.equal(moves.at(-1).zoom,17.4,'High zoom must not flatten the beat at the old zoom-16 cap');
 camera.reset();now=600;zoom=22;camera.show({lng:5,lat:4},0,120,.2);assert.equal(moves.at(-1).zoom,21.6,'At max zoom the kick goes outwards');
 now=700;camera.show({lng:5,lat:4},.25,120,.2);assert.equal(moves.at(-1).zoom,22,'The beat returns to the original zoom without drifting');
 camera.reset();
 camera.destroy();assert.equal(events.size,0);assert.equal(mediaListeners.size,0);
 console.log('PASS: YouTube links reject lookalike hosts; tap tempo, bounded beat pulses, camera restoration, reduced motion and drag cleanup work.');
}finally{globalThis.window=originalWindow;globalThis.performance=originalPerformance;}
