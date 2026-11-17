import assert from 'node:assert/strict';
import {riders,raceTrack,duration,sampleAt} from '../web/mapper/experiments/durand-data';
const rider=(id:string)=>riders.find(rider=>rider.id===id)!;
const at=(id:string,time:number)=>sampleAt(rider(id).samples,time).meters;
for(const rider of riders){
 assert.equal(rider.samples[0].seconds,0);assert.equal(rider.samples[0].meters,0);
 for(let index=1;index<rider.samples.length;index++){
  assert.ok(rider.samples[index].seconds>rider.samples[index-1].seconds);
  assert.ok(rider.samples[index].meters>=rider.samples[index-1].meters);
 }
 assert.equal(sampleAt(rider.samples,-10).meters,0);
 assert.equal(sampleAt(rider.samples,duration+100).meters,raceTrack.total);
 assert.equal(sampleAt(rider.samples,duration+100).speed,0);
}
assert.ok(at('riley',150)-at('alex',150)>raceTrack.total*.04,'Attack produces a visible gap');
assert.equal(at('riley',300),at('alex',300),'The group catches the first attacker');
assert.ok(at('jules',420)-at('alex',420)>raceTrack.total*.06,'Counterattack opens another gap');
assert.equal(at('jules',540),at('alex',540),'The second attacker is caught');
assert.equal(at('sam',612),raceTrack.total);assert.ok(at('riley',612)<raceTrack.total,'Sprint winner finishes before the earlier attacker');
assert.ok(sampleAt(rider('riley').samples,100).speed>sampleAt(rider('riley').samples,220).speed,'Playback changes with recorded speed instead of average pace');
const middle=sampleAt(rider('jules').samples,390).meters;
assert.ok(Math.abs(middle-(at('jules',360)+at('jules',420))/2)<1e-8,'Scrubbing interpolates by elapsed time');
console.log('PASS: simulated Durand replay has changing speeds, two attacks and catches, deterministic scrubbing, and a timestamp-based sprint finish.');
