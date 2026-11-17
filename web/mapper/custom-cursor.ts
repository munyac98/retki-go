export type CustomCursor={imageData?:string;stillData?:string;url:string;stillURL:string;size:number;offset:number;circle:boolean;flip:boolean};
const changeEvent='retki:custom-cursor';
let current:CustomCursor|null=null;
export const readCustomCursor=()=>current;
export function subscribeCustomCursor(listener:()=>void){
 window.addEventListener(changeEvent,listener);
 return ()=>window.removeEventListener(changeEvent,listener);
}
export function releaseCustomCursor(cursor:CustomCursor){URL.revokeObjectURL(cursor.url);URL.revokeObjectURL(cursor.stillURL);}
export function replaceCustomCursor(cursor:CustomCursor|null){
 const previous=current;current=cursor;
 window.dispatchEvent(new Event(changeEvent));
 if(previous&&previous!==cursor)releaseCustomCursor(previous);
}
export function configureCustomCursor(patch:Partial<Pick<CustomCursor,'size'|'offset'|'circle'|'flip'>>){
 if(!current)return;
 const next={...current,...patch};
 if(!Number.isFinite(next.size)||next.size<16||next.size>64||!Number.isFinite(next.offset)||next.offset< -32||next.offset>32)return;
 current=next;window.dispatchEvent(new Event(changeEvent));
}
function dataURL(blob:Blob):Promise<string>{
 return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result as string);reader.onerror=()=>reject(new Error('The image could not be prepared for saving.'));reader.readAsDataURL(blob);});
}
/** Decode locally; save a bounded image and a still frame with the route settings. */
export async function loadCustomCursor(file:File):Promise<CustomCursor>{
 if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type))throw new Error('Choose a PNG, JPG, WebP or GIF image.');
 if(file.size>2*1024*1024)throw new Error('Choose an image smaller than 2 MB.');
 const url=URL.createObjectURL(file);let stillURL:string|undefined;
 try{
  const image=new Image();
  await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error('This image could not be opened. Try another file.'));image.src=url;});
  if(image.naturalWidth>2048||image.naturalHeight>2048)throw new Error('Choose an image no larger than 2048 × 2048 pixels.');
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,128/Math.max(image.naturalWidth,image.naturalHeight));
  canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  const context=canvas.getContext('2d');
  if(!context)throw new Error('Your browser could not prepare the image. Try another browser.');
  context.drawImage(image,0,0,canvas.width,canvas.height);
  const still=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Your browser could not prepare the image. Try another file.')),'image/png'));
  stillURL=URL.createObjectURL(still);
  const stillData=await dataURL(still);
  const imageData=file.type==='image/gif'?await dataURL(file):stillData;
  return {url,stillURL,imageData,stillData,size:28,offset:-7,circle:false,flip:false};
 }catch(error){URL.revokeObjectURL(url);if(stillURL)URL.revokeObjectURL(stillURL);throw error;}
}
