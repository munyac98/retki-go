import assert from 'node:assert/strict';
import {bindPlaybackArrows} from '../web/mapper/playback-arrows';
let enabled=true,layer=true,visibility='visible',writes=0;
const events=new Set<()=>void>();
const map={
 getLayer:()=>layer?{}:undefined,
 getLayoutProperty:()=>visibility,
 setLayoutProperty:(_id:string,_property:string,value:string)=>{visibility=value;writes++;events.forEach(listener=>listener());},
 on:(_event:string,listener:()=>void)=>{events.add(listener);},
 off:(_event:string,listener:()=>void)=>{events.delete(listener);},
};
const getDocument=()=>({style:{direction:{enabled}}});
const arrows=bindPlaybackArrows(map as any,getDocument);
arrows.setPlaying(true);assert.equal(visibility,'none');assert.equal(enabled,true,'Playback cannot change the saved preference');
const count=writes;arrows.setPlaying(true);assert.equal(writes,count,'Unchanged layout cannot cause a style-event loop');
visibility='visible';events.forEach(listener=>listener());assert.equal(visibility,'none','Document redraws must not reveal arrows during playback');
layer=false;arrows.setPlaying(true);layer=true;visibility='visible';events.forEach(listener=>listener());assert.equal(visibility,'none','Restored style layers retain the playback override');
enabled=false;arrows.setPlaying(false);assert.equal(visibility,'none','An originally hidden arrow layer stays hidden');
enabled=true;arrows.setPlaying(false);assert.equal(visibility,'visible');
arrows.setPlaying(true);enabled=false;arrows.destroy();assert.equal(visibility,'none','Cleanup restores the latest saved setting');assert.equal(events.size,0);
console.log('PASS: arrows hide only for playback, survive redraw/style reload, restore current preferences, avoid event loops, and clean up.');
