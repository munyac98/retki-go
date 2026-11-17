import assert from 'node:assert/strict';
import {PaceRiderAppearance} from '../web/mapper/PaceRiderAppearance';
import {CustomCursorPicker} from '../web/mapper/CustomCursorPicker';
import {HookHarness,nodes} from './mapper-hooks-harness';
import {configureCustomCursor,loadCustomCursor,readCustomCursor,releaseCustomCursor,replaceCustomCursor,subscribeCustomCursor} from '../web/mapper/custom-cursor';
import {createRouteCursor,readCursorChoice,setCursorChoice} from '../web/mapper/route-cursor';
const originalWindow=globalThis.window,originalDocument=globalThis.document,originalImage=globalThis.Image,originalStorage=globalThis.localStorage;
const originalCreate=URL.createObjectURL,originalRevoke=URL.revokeObjectURL,originalReader=globalThis.FileReader;
globalThis.FileReader=class{result='';onload?:()=>void;readAsDataURL(blob:Blob){this.result=`data:${blob.type};base64,eA==`;queueMicrotask(()=>this.onload?.());}} as any;
let defer=false;const pendingImages:(()=>void)[]=[];
let next=0,width=64,broken=false;const revoked:string[]=[];const elements:any[]=[];
const mediaListeners=new Set<()=>void>();
const media={matches:false,addEventListener:(_name:string,listener:()=>void)=>mediaListeners.add(listener),removeEventListener:(_name:string,listener:()=>void)=>mediaListeners.delete(listener)};
globalThis.window=Object.assign(new EventTarget(),{matchMedia:()=>media}) as any;
globalThis.localStorage={getItem:()=>null,setItem(){}} as any;
URL.createObjectURL=()=>`blob:test-${++next}`;URL.revokeObjectURL=url=>{revoked.push(url);};
class TestImage{
 naturalWidth=width;naturalHeight=64;onload?:()=>void;onerror?:()=>void;
 set src(_value:string){const complete=()=>broken?this.onerror?.():this.onload?.();if(defer)pendingImages.push(complete);else queueMicrotask(complete);}
}
globalThis.Image=TestImage as any;
globalThis.document={createElement:(tag:string)=>{
 if(tag==='canvas')return {width:0,height:0,getContext:()=>({drawImage(){}}),toBlob:(callback:any)=>callback(new Blob(['still'],{type:'image/png'}))};
 const el={className:'',innerHTML:'',children:[] as any[],style:{values:{} as Record<string,string>,setProperty(key:string,value:string){this.values[key]=value;}},setAttribute(){},append(child:any){this.children.push(child);},replaceChildren(...children:any[]){this.children=children;}};
 elements.push(el);return el;
}} as any;
try{
 await assert.rejects(loadCustomCursor(new File(['x'],'bad.svg',{type:'image/svg+xml'})),/PNG, JPG/);
 await assert.rejects(loadCustomCursor(new File([new Uint8Array(2*1024*1024+1)],'big.png',{type:'image/png'})),/2 MB/);assert.equal(next,0);
 broken=true;await assert.rejects(loadCustomCursor(new File(['x'],'bad.png',{type:'image/png'})),/could not be opened/);assert.deepEqual(revoked,['blob:test-1']);broken=false;
 width=2049;await assert.rejects(loadCustomCursor(new File(['x'],'wide.png',{type:'image/png'})),/2048/);assert.ok(revoked.includes('blob:test-2'));width=64;
 const custom=await loadCustomCursor(new File(['gif'],'pet.gif',{type:'image/gif'}));assert.notEqual(custom.url,custom.stillURL);
 let notifications=0;const unsubscribe=subscribeCustomCursor(()=>notifications++);replaceCustomCursor(custom);setCursorChoice('custom');assert.equal(readCursorChoice(),'custom');
 let removed=0;const marker={setLngLat(){return this;},addTo(){return this;},remove(){removed++;return this;}};
 const cursor=createRouteCursor({project:()=>({x:0,y:0})} as any,()=>marker as any);
 cursor.show({lng:0,lat:0});
 const root=elements[0];assert.match(root.className,/route-cursor--custom/);assert.equal(root.style.values['--cursor-size'],'28px');assert.equal(root.children[0].children[0].src,custom.url);assert.equal(root.children[0].style.values['--cursor-facing'],'1','Custom faces do not mirror by default');
 media.matches=true;mediaListeners.forEach(listener=>listener());assert.equal(root.children[0].children[0].src,custom.stillURL,'Reduced motion freezes animated uploads');
 configureCustomCursor({size:40,offset:3,circle:true,flip:true});assert.equal(root.style.values['--cursor-size'],'40px');assert.equal(root.style.values['--cursor-offset'],'3px');assert.equal(root.children[0].children[0].className,'is-circle');assert.equal(root.children[0].style.values['--cursor-facing'],undefined);
 const valid=readCustomCursor();configureCustomCursor({size:500});assert.equal(readCustomCursor(),valid);configureCustomCursor({offset:NaN});assert.equal(readCustomCursor(),valid);
 const replacement=await loadCustomCursor(new File(['png'],'pet.png',{type:'image/png'}));replaceCustomCursor(replacement);assert.ok(revoked.includes(custom.url));assert.ok(revoked.includes(custom.stillURL));assert.equal(readCursorChoice(),'custom');
 replaceCustomCursor(null);assert.equal(readCursorChoice(),'dot');assert.ok(revoked.includes(replacement.url));assert.ok(revoked.includes(replacement.stillURL));assert.equal(root.className.includes('route-profile-marker'),true);
 const stale=await loadCustomCursor(new File(['png'],'stale.png',{type:'image/png'}));releaseCustomCursor(stale);assert.ok(revoked.includes(stale.url));assert.ok(revoked.includes(stale.stillURL));
 cursor.destroy();unsubscribe();assert.equal(mediaListeners.size,0);assert.equal(removed,1);assert.equal(notifications,4);
 // A late decode cannot override a newer selection or install an image after unmount.
 defer=true;setCursorChoice('duck');
 const picker=new HookHarness(()=>CustomCursorPicker({selected:readCursorChoice()}));picker.flush();
 const choose=()=>nodes(picker.value).find(node=>node.type==='input'&&node.props.type==='file').props.onChange({target:{files:[new File(['png'],'delayed.png',{type:'image/png'})],value:'file'}});
 choose();setCursorChoice('snail');pendingImages.shift()!();
 for(let i=0;i<16;i++)await Promise.resolve();picker.flush();
 assert.equal(readCursorChoice(),'snail','Choosing a different animal while decoding must win');assert.ok(readCustomCursor());
 replaceCustomCursor(null);picker.flush();const before=next;
 choose();picker.dispose();pendingImages.shift()!();
 for(let i=0;i<16;i++)await Promise.resolve();
 assert.equal(readCustomCursor(),null,'Unmounted upload controls must not install a decoded image');
 assert.ok(revoked.includes(`blob:test-${before+1}`));assert.ok(revoked.includes(`blob:test-${before+2}`));
 // A comparison upload is local to its rider and cannot finish after deletion.
 let riderImage:any=null;
 const appearance=new HookHarness(()=>PaceRiderAppearance({index:0,avatar:'cat',image:riderImage,size:24,onAvatar(){},onImage:image=>{riderImage=image;},onSize(){}}));appearance.flush();
 const chooseRider=()=>nodes(appearance.value).find(node=>node.type==='input'&&node.props.type==='file').props.onChange({target:{files:[new File(['png'],'face.png',{type:'image/png'})],value:'file'}});
 chooseRider();appearance.dispose();const beforeDiscard=next;pendingImages.shift()!();
 for(let i=0;i<16;i++)await Promise.resolve();assert.equal(riderImage,null);assert.ok(revoked.includes(`blob:test-${beforeDiscard}`),'A removed rider’s late upload releases its image');
 const latest=new HookHarness(()=>PaceRiderAppearance({index:0,avatar:'cat',image:riderImage,size:24,onAvatar(){},onImage:image=>{riderImage=image;},onSize(){}}));latest.flush();
 const chooseLatest=(type='image/png')=>nodes(latest.value).find(node=>node.type==='input'&&node.props.type==='file').props.onChange({target:{files:[new File(['image'],'face.png',{type})],value:'file'}});
 const startUpload=next;chooseLatest();chooseLatest();pendingImages.splice(1,1)[0]();
 for(let i=0;i<16;i++)await Promise.resolve();latest.flush();assert.equal(riderImage.url,`blob:test-${startUpload+2}`,'The latest upload wins');assert.equal(riderImage.circle,true);
 pendingImages.shift()!();for(let i=0;i<16;i++)await Promise.resolve();assert.equal(riderImage.url,`blob:test-${startUpload+2}`);assert.ok(revoked.includes(`blob:test-${startUpload+1}`),'Superseded upload URLs are released');
 chooseLatest('image/svg+xml');for(let i=0;i<16;i++)await Promise.resolve();latest.flush();assert.ok(nodes(latest.value).some(node=>node.props?.role==='alert'));assert.equal(riderImage.url,`blob:test-${startUpload+2}`,'A bad replacement keeps the previous valid image');
 assert.equal(readCustomCursor(),null,'Comparison images never modify the route’s global custom marker');latest.dispose();releaseCustomCursor(riderImage);riderImage=null;
 console.log('PASS: custom image validation, decode failures, still frames, size/crop/offset/flip, live marker updates, removal fallback and object URL cleanup.');
}finally{replaceCustomCursor(null);setCursorChoice('dot');globalThis.window=originalWindow;globalThis.document=originalDocument;globalThis.Image=originalImage;globalThis.localStorage=originalStorage;URL.createObjectURL=originalCreate;URL.revokeObjectURL=originalRevoke;globalThis.FileReader=originalReader;}
