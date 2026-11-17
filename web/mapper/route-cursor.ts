import {readCustomCursor,subscribeCustomCursor,type CustomCursor} from './custom-cursor';
import type {Map, Marker} from 'mapbox-gl';

type Point = {lng:number;lat:number};
export const cursorChoices = [
 {id:'dot',label:'Dot'},
 {id:'cat',label:'Cat'},
 {id:'duck',label:'Duck'},
 {id:'snail',label:'Snail'},
 {id:'dog',label:'Dog'},
 {id:'cockatiel',label:'Cockatiel'},
 {id:'crab',label:'Crab'},
 {id:'snake',label:'Snake'},
 {id:'turtle',label:'Turtle'},
 {id:'panda',label:'Panda'},
 {id:'chicken',label:'Chicken'},
 {id:'raccoon',label:'Raccoon'},
 {id:'rat',label:'Rat'},
 {id:'monkey',label:'Monkey'},
] as const;
export type CursorChoice = typeof cursorChoices[number]['id']|'custom';
const changeEvent='retki:route-cursor';
let selected:CursorChoice='dot';
const validated=(value:unknown):CursorChoice=>{
 if(value==='custom'&&readCustomCursor())return 'custom';
 return cursorChoices.find(choice=>choice.id===value)?.id??'dot';
};
// The route document owns saved settings. This page-local store only connects
// its builder controls to the map; another tab must never change this route.
export function readCursorChoice():CursorChoice {
 selected=validated(selected);return selected;
}
export function setCursorChoice(value:CursorChoice){
 selected=validated(value);
 window.dispatchEvent(new Event(changeEvent));
}
export function subscribeCursorChoice(listener:()=>void){
 const unsubscribeCustom=subscribeCustomCursor(listener);
 window.addEventListener(changeEvent,listener);
 return ()=>{unsubscribeCustom();window.removeEventListener(changeEvent,listener);};
}

// All markup is fixed artwork, never route names or other user input.
export function cursorArtwork(choice:CursorChoice,moving:boolean):string {
 if(choice==='custom')return '';
 if(choice==='cat')return `<img src="/assets/route-cursors/cat${moving?'-walk':''}.svg" alt="" draggable="false"/>`;
 if(choice==='dot')return '<span class="route-cursor-dot"></span>';
 return `<img src="/assets/route-cursors/${choice}${moving?'-walk.gif':'.png'}" alt="" draggable="false"/>`;
}

/** One view-only marker, shared by map hover and elevation inspection. */
export function createRouteCursor(map:Pick<Map,'project'>,createMarker:(element:HTMLElement)=>Marker,appearance?:()=>{choice:CursorChoice;custom:CustomCursor|null}){
 const element=document.createElement('span');
 element.setAttribute('aria-hidden','true');
 const media=window.matchMedia('(prefers-reduced-motion: reduce)');
 let marker:Marker|undefined,visible=false,previous:Point|undefined,disposed=false;
 const paint=()=>{
  const configured=appearance?.();
  const choice=configured?.choice??readCursorChoice();
  const custom=choice==='custom'?(configured?configured.custom:readCustomCursor()):null;
  if(custom){
   element.className='route-cursor route-cursor--character route-cursor--custom';
   element.style.setProperty('--cursor-size',`${custom.size}px`);
   element.style.setProperty('--cursor-offset',`${custom.offset}px`);
   const art=document.createElement('span');art.className='route-cursor__character';
   if(!custom.flip)art.style.setProperty('--cursor-facing','1');
   const image=document.createElement('img');image.src=media.matches?custom.stillURL:custom.url;image.alt='';image.draggable=false;
   if(custom.circle)image.className='is-circle';
   art.append(image);element.replaceChildren(art);
   return;
  }
  element.className=choice==='dot'?'route-profile-marker route-cursor':'route-cursor route-cursor--character';
  element.innerHTML=choice==='dot'?'':`<span class="route-cursor__character">${cursorArtwork(choice,!media.matches)}</span>`;
 };
 paint();
 const unsubscribe=appearance?()=>{}:subscribeCursorChoice(paint);
 media.addEventListener('change',paint);
 return {
  refresh:paint,
  show(point:Point|null){
   if(disposed)return;
   if(!point){marker?.remove();visible=false;previous=undefined;return;}
   if(previous){
    const dx=map.project([point.lng,point.lat]).x-map.project([previous.lng,previous.lat]).x;
    if(Math.abs(dx)>2){element.style.setProperty('--cursor-facing',dx<0?'-1':'1');previous=point;}
   }
   previous??=point;
   marker??=createMarker(element);
   marker.setLngLat([point.lng,point.lat]);
   if(!visible){marker.addTo(map as Map);visible=true;}
  },
  destroy(){disposed=true;marker?.remove();unsubscribe();media.removeEventListener('change',paint);},
 };
}
