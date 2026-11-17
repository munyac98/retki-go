import {useCallback,useEffect,useRef,useState} from 'react';
import {releaseCustomCursor,type CustomCursor} from './custom-cursor';
/** Comparison images belong to this page, never the global/saved route cursor. */
export function usePaceImages(riders:readonly {id:string}[]){
 const [images,setImages]=useState<Readonly<Record<string,CustomCursor>>>({});
 const current=useRef<Readonly<Record<string,CustomCursor>>>({});
 const replace=useCallback((id:string,image:CustomCursor|null)=>{
  const previous=current.current[id];
  const next={...current.current};
  if(image)next[id]=image;else delete next[id];
  current.current=next;setImages(next);
  if(previous&&previous.url!==image?.url)releaseCustomCursor(previous);
 },[]);
 useEffect(()=>{
  const removed=Object.keys(current.current).filter(id=>!riders.some(rider=>rider.id===id));
  for(const id of removed)replace(id,null);
 },[riders,replace]);
 useEffect(()=>()=>{
  Object.values(current.current).forEach(releaseCustomCursor);
  current.current={};
 },[]);
 return {images,replace};
}
