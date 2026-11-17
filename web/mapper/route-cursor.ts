import type {Map, Marker} from 'mapbox-gl';

type Point = {lng:number;lat:number};
export const cursorChoices = [
 {id:'dot',label:'Dot'},
 {id:'cyclist',label:'Cyclist'},
 {id:'duck',label:'Duck'},
 {id:'snail',label:'Snail'},
] as const;
export type CursorChoice = typeof cursorChoices[number]['id'];
const storageKey='retki.route-cursor';
const changeEvent='retki:route-cursor';
let selected:CursorChoice|undefined;
const validated=(value:unknown):CursorChoice=>cursorChoices.find(choice=>choice.id===value)?.id??'dot';
export function readCursorChoice():CursorChoice {
 if(selected)return selected;
 try{selected=validated(localStorage.getItem(storageKey));}catch{selected='dot';}
 return selected;
}
export function setCursorChoice(value:CursorChoice){
 selected=validated(value);
 try{localStorage.setItem(storageKey,selected);}catch{/* The current view still works when browser storage is unavailable. */}
 window.dispatchEvent(new Event(changeEvent));
}
export function subscribeCursorChoice(listener:()=>void){
 const storage=(event:StorageEvent)=>{
  if(event.key!==storageKey&&event.key!==null)return;
  selected=validated(event.newValue);listener();
 };
 window.addEventListener(changeEvent,listener);window.addEventListener('storage',storage);
 return ()=>{window.removeEventListener(changeEvent,listener);window.removeEventListener('storage',storage);};
}

// All markup is fixed artwork, never route names or other user input.
export function cursorArtwork(choice:CursorChoice,moving:boolean):string {
 if(choice==='dot')return '<span class="route-cursor-dot"></span>';
 if(choice==='duck'||choice==='snail')return `<img src="/assets/route-cursors/${choice}${moving?'-walk.gif':'.png'}" alt="" draggable="false"/>`;
 const rotate=(x:number)=>moving?`<animateTransform attributeName="transform" type="rotate" from="0 ${x} 56" to="360 ${x} 56" dur="1s" repeatCount="indefinite"/>`:'';
 const leg=(values:string)=>moving?`<animate attributeName="d" values="${values}" dur=".65s" repeatCount="indefinite"/>`:'';
 return `<svg viewBox="0 0 96 76" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
 <ellipse cx="50" cy="72" rx="32" ry="2" fill="#182a3225"/>
 <g stroke="#233740" stroke-width="3"><circle cx="25" cy="56" r="14" fill="#ffffffc9"/><circle cx="75" cy="56" r="14" fill="#ffffffc9"/></g>
 <g stroke="#79909a" stroke-width="1.2"><g><path d="M25 42v28M11 56h28M15 46l20 20M15 66l20-20"/>${rotate(25)}</g><g><path d="M75 42v28M61 56h28M65 46l20 20M65 66l20-20"/>${rotate(75)}</g></g>
 <path d="M25 56 38 34 45 56H25m20 0 19-22H38m26 0 11 22M62 29l4 9m-33-5h11m18-4h11q6 0 3 6" stroke="#1e6169" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
 <circle cx="45" cy="53" r="4" fill="#233740"/>
 <path d="M47 28 35 38 39 53" stroke="#b97856" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">${leg('M47 28 35 38 39 53;M47 28 49 37 45 47;M47 28 55 42 51 53;M47 28 41 43 45 59;M47 28 35 38 39 53')}</path>
 <path d="M47 28 55 42 51 53" stroke="#e3ac85" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">${leg('M47 28 55 42 51 53;M47 28 41 43 45 59;M47 28 35 38 39 53;M47 28 49 37 45 47;M47 28 55 42 51 53')}</path>
 <path d="m43 24 8-6q6-3 11 3l-7 9-10 1Z" fill="#ffd43b" stroke="#26363c" stroke-width="1.5"/>
 <path d="m43 27 7 3-3 6-8-4Z" fill="#26363c"/>
 <path d="m59 23 5 11 10-1" stroke="#e3ac85" stroke-width="4" stroke-linecap="round"/>
 <path d="m60 20 3-3" stroke="#e3ac85" stroke-width="5"/>
 <circle cx="66" cy="13" r="6" fill="#e3ac85"/>
 <path d="M59 12q0-10 10-7l5 6-10 1Z" fill="white" stroke="#26363c" stroke-width="1.5"/>
 <path d="m63 7 2 3m3-3 2 3M68 14h5" stroke="#26363c" stroke-width="1.5" stroke-linecap="round"/>
 </svg>`;
}

/** One view-only marker, shared by map hover and elevation inspection. */
export function createRouteCursor(map:Pick<Map,'project'>,createMarker:(element:HTMLElement)=>Marker){
 const element=document.createElement('span');
 element.setAttribute('aria-hidden','true');
 const media=window.matchMedia('(prefers-reduced-motion: reduce)');
 let marker:Marker|undefined,visible=false,previous:Point|undefined,disposed=false;
 const paint=()=>{
  const choice=readCursorChoice();
  element.className=`route-profile-marker route-cursor${choice==='dot'?'':' route-cursor--character'}`;
  element.innerHTML=choice==='dot'?'':`<span class="route-cursor__character">${cursorArtwork(choice,!media.matches)}</span>`;
 };
 paint();
 const unsubscribe=subscribeCursorChoice(paint);
 media.addEventListener('change',paint);
 return {
  show(point:Point|null){
   if(disposed)return;
   if(!point){marker?.remove();visible=false;previous=undefined;return;}
   if(previous){
    const dx=map.project([point.lng,point.lat]).x-map.project([previous.lng,previous.lat]).x;
    if(Math.abs(dx)>2)element.style.setProperty('--cursor-facing',dx<0?'-1':'1');
   }
   previous=point;
   marker??=createMarker(element);
   marker.setLngLat([point.lng,point.lat]);
   if(!visible){marker.addTo(map as Map);visible=true;}
  },
  destroy(){disposed=true;marker?.remove();unsubscribe();media.removeEventListener('change',paint);},
 };
}
