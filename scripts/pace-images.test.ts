import assert from 'node:assert/strict';
import {HookHarness} from './mapper-hooks-harness';
import {usePaceImages} from '../web/mapper/use-pace-images';
import type {CustomCursor} from '../web/mapper/custom-cursor';
const originalRevoke=URL.revokeObjectURL;
const revoked:string[]=[];URL.revokeObjectURL=url=>{revoked.push(url);};
const image=(id:string):CustomCursor=>({url:`blob:${id}`,stillURL:`blob:${id}-still`,size:24,offset:0,circle:true,flip:false});
let riders=[{id:'a'},{id:'b'}];
const h=new HookHarness(()=>usePaceImages(riders));
try{
 h.flush();const first=image('first'),second=image('second');
 h.value.replace('a',first);h.flush();h.value.replace('b',second);h.flush();assert.equal(revoked.length,0);
 h.value.replace('a',{...first,circle:false});h.flush();assert.equal(revoked.length,0,'A crop change must not revoke the same image URLs');
 const replacement=image('replacement');h.value.replace('a',replacement);h.flush();assert.deepEqual(revoked,['blob:first','blob:first-still']);assert.equal(h.value.images.b,second);
 riders=[{id:'b'}];h.render();assert.equal(h.value.images.a,undefined);assert.ok(revoked.includes(replacement.url),'Deleting a rider releases its upload');
 h.dispose();assert.ok(revoked.includes(second.url));assert.ok(revoked.includes(second.stillURL));
 console.log('PASS: per-rider images stay independent and release URLs on replacement, deletion and unmount; crop edits retain URLs.');
}finally{URL.revokeObjectURL=originalRevoke;}
