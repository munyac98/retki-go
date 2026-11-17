import {useEffect,useRef,useState} from 'react';
import {cursorChoices} from './route-cursor';
import {loadCustomCursor,releaseCustomCursor,type CustomCursor} from './custom-cursor';
import type {PaceRider} from './pace-comparison';
export function PaceRiderAppearance({index,avatar,image,size,onAvatar,onImage,onSize}:{index:number;avatar:PaceRider['avatar'];image:CustomCursor|null;size:number;onAvatar:(avatar:PaceRider['avatar'])=>void;onImage:(image:CustomCursor|null)=>void;onSize:(size:number)=>void}){
 const [loading,setLoading]=useState(false),[error,setError]=useState('');
 const request=useRef(0);
 useEffect(()=>()=>{request.current++;},[]);
 function cancel(){request.current++;setLoading(false);setError('');}
 async function upload(file:File){
  const token=++request.current;setLoading(true);setError('');
  try{
   const loaded=await loadCustomCursor(file);
   if(token!==request.current){releaseCustomCursor(loaded);return;}
   onImage({...loaded,circle:true,offset:0,flip:false});
  }catch(error){if(token===request.current)setError(error instanceof Error?error.message:String(error));}
  finally{if(token===request.current)setLoading(false);}
 }
 return <div className="pace-appearance">
  <div className="pace-appearance__choices">
   <label>Marker<select aria-label={`Rider ${index+1} marker`} value={image?'custom':avatar} onChange={event=>{if(event.target.value==='custom')return;cancel();onImage(null);onAvatar(event.target.value as PaceRider['avatar']);}}>
    {image&&<option value="custom">Custom image</option>}
    {cursorChoices.map(choice=><option key={choice.id} value={choice.id}>{choice.label}</option>)}
   </select></label>
   <label className="pace-appearance__upload">{loading?'Replace image…':'Upload image'}<input aria-label={`Rider ${index+1} custom image`} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file)void upload(file);}}/></label>
   {image&&<button type="button" onClick={()=>{cancel();onImage(null);}}>Remove image</button>}
  </div>
  <label className="pace-comparison__size">Marker size <output>{size} px</output><input aria-label={`Rider ${index+1} marker size`} type="range" min="16" max="48" step="2" value={size} onChange={event=>onSize(Number(event.target.value))}/></label>
  {image&&<label className="pace-appearance__crop"><input type="checkbox" checked={image.circle} onChange={event=>onImage({...image,circle:event.target.checked})}/>Circle crop</label>}
  {loading&&<p role="status">Preparing image…</p>}
  {error&&<p className="pace-appearance__error" role="alert">{error}</p>}
  <small>PNG, JPG, WebP or GIF · up to 2 MB · 2048 × 2048 max. Kept on this page only.</small>
 </div>;
}
