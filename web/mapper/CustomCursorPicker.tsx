import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {configureCustomCursor,loadCustomCursor,readCustomCursor,releaseCustomCursor,replaceCustomCursor,subscribeCustomCursor} from './custom-cursor';
import {readCursorChoice,setCursorChoice,type CursorChoice} from './route-cursor';

export function CustomCursorPicker({selected}:{selected:CursorChoice}){
 const custom=useSyncExternalStore(subscribeCustomCursor,readCustomCursor,()=>null);
 const [loading,setLoading]=useState(false),[error,setError]=useState('');
 const request=useRef(0);
 useEffect(()=>()=>{request.current++;},[]);
 async function upload(file:File){
  const token=++request.current,startingChoice=readCursorChoice();setLoading(true);setError('');
  try{
   const cursor=await loadCustomCursor(file);
   if(token!==request.current){releaseCustomCursor(cursor);return;}
   const select=readCursorChoice()===startingChoice;
   replaceCustomCursor(cursor);if(select)setCursorChoice('custom');
  }catch(error){if(token===request.current)setError((error as Error).message);}
  finally{if(token===request.current)setLoading(false);}
 }
 return <details className="route-custom-cursor">
  <summary>Use your own image</summary>
  <div className="route-custom-cursor__controls">
   <p className="control-hint">A face, bike, pet—whatever. PNG, JPG, WebP or GIF, up to 2 MB and 2048 × 2048 pixels. Saved with the route. When the route is shared, public viewers can see this image.</p>
   <label>Choose image<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={loading} onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file)void upload(file);}}/></label>
   {loading&&<p role="status">Preparing image…</p>}
   {error&&<p className="notice is-error" role="alert">{error}</p>}
   {custom&&<>
    <div className="route-custom-cursor__preview">
     <img src={custom.stillURL} alt="Your custom route marker" className={custom.circle?'is-circle':''}/>
     <button type="button" aria-pressed={selected==='custom'} onClick={()=>setCursorChoice('custom')}>Use custom image</button>
     <button type="button" disabled={loading} onClick={()=>{replaceCustomCursor(null);setCursorChoice('dot');setError('');}}>Remove</button>
    </div>
    <label className="route-music__slider">Size <output>{custom.size} px</output><input aria-label="Custom marker size" type="range" min="16" max="64" step="1" value={custom.size} onChange={event=>configureCustomCursor({size:Number(event.target.value)})}/></label>
    <label className="route-music__slider">Vertical position <output>{custom.offset} px</output><input aria-label="Custom marker vertical position" type="range" min="-32" max="32" step="1" value={custom.offset} onChange={event=>configureCustomCursor({offset:Number(event.target.value)})}/></label>
    <label>Shape<select value={custom.circle?'circle':'original'} onChange={event=>configureCustomCursor({circle:event.target.value==='circle'})}><option value="original">Original</option><option value="circle">Circle crop</option></select></label>
    <label className="route-custom-cursor__checkbox"><input type="checkbox" checked={custom.flip} onChange={event=>configureCustomCursor({flip:event.target.checked})}/>Flip with travel direction</label>
   </>}
  </div>
 </details>;
}
