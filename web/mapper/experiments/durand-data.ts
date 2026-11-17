import type {CursorChoice} from '../route-cursor';
import {createPaceTrack, type PacePoint} from '../pace-comparison';

// An illustrative Hamilton circuit, not a recording or an official Durand course.
export const course: readonly PacePoint[] = [
 {lng:-79.8845,lat:43.2493},{lng:-79.8845,lat:43.2536},{lng:-79.8844,lat:43.2578},
 {lng:-79.8778,lat:43.2578},{lng:-79.8705,lat:43.2577},{lng:-79.8634,lat:43.2576},
 {lng:-79.8635,lat:43.2535},{lng:-79.8636,lat:43.2492},{lng:-79.8637,lat:43.2449},
 {lng:-79.8706,lat:43.2450},{lng:-79.8776,lat:43.2451},{lng:-79.8846,lat:43.2452},
 {lng:-79.8845,lat:43.2493},
];
export const raceTrack = createPaceTrack(course);
export type RaceSample = Readonly<{seconds:number; meters:number}>;
export type DemoRider = Readonly<{id:string;name:string;color:string;avatar:Exclude<CursorChoice,'custom'>;samples:readonly RaceSample[]}>;
const pack = [0,.08,.17,.26,.36,.45,.55,.65,.75,.85,.94];
function recording(progress:readonly number[],finish:number):RaceSample[]{
 return [...progress.map((fraction,index)=>({seconds:index*60,meters:fraction*raceTrack.total})),{seconds:finish,meters:raceTrack.total}];
}
export const riders:readonly DemoRider[] = [
 {id:'riley',name:'Riley',color:'#a95432',avatar:'cat',samples:recording([0,.08,.22,.32,.37,.45,.55,.65,.75,.85,.95],620)},
 {id:'jules',name:'Jules',color:'#596c9b',avatar:'dog',samples:recording([0,.08,.17,.26,.36,.45,.60,.72,.79,.85,.94],628)},
 {id:'sam',name:'Sam',color:'#285b4d',avatar:'duck',samples:recording([...pack.slice(0,10),.98],612)},
 {id:'alex',name:'Alex',color:'#93733f',avatar:'panda',samples:recording(pack,633)},
 {id:'morgan',name:'Morgan',color:'#825b81',avatar:'turtle',samples:recording(pack.map((fraction,index)=>Math.max(0,fraction-(index? .003:0))),638)},
 {id:'kit',name:'Kit',color:'#3e7b86',avatar:'cockatiel',samples:recording(pack.map((fraction,index)=>Math.max(0,fraction-(index? .006:0))),644)},
];
export const duration = Math.max(...riders.map(rider=>rider.samples.at(-1)!.seconds));
export const moments = [
 {seconds:0,label:'Roll out',headline:'Together at the start',detail:'Six simulated riders. One clock. Watch the gaps open and close.'},
 {seconds:100,label:'Attack',headline:'Riley goes clear',detail:'The cat accelerates away from the group. The gap is distance on the road, not a different replay speed.'},
 {seconds:300,label:'Catch',headline:'Back together',detail:'The group catches Riley. Everyone reaches the same part of the course at the same time.'},
 {seconds:355,label:'Counter',headline:'Jules counterattacks',detail:'A second acceleration opens a new gap. Riley is back in the chasing group.'},
 {seconds:540,label:'Caught again',headline:'The chase comes back',detail:'Jules is caught. The leading riders are together again before the finish.'},
 {seconds:590,label:'Sprint',headline:'Sam opens the sprint',detail:'Watch the duck come through. Different finishing times determine the final order.'},
] as const;

/** Interpolate recorded distance against time; never average speed or GPS point index. */
export function sampleAt(samples:readonly RaceSample[],seconds:number){
 let index=1;
 while(index<samples.length-1&&samples[index].seconds<seconds)index++;
 const a=samples[index-1],b=samples[index];
 const fraction=Math.max(0,Math.min(1,(seconds-a.seconds)/(b.seconds-a.seconds)));
 return {meters:a.meters+(b.meters-a.meters)*fraction,speed:seconds>=samples.at(-1)!.seconds?0:(b.meters-a.meters)/(b.seconds-a.seconds)*3.6};
}
