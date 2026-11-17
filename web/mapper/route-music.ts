export type MusicClip={videoId:string;start:number;duration:number};
export function youtubeVideoId(value:string):string|null {
 try{
  const url=new URL(value);
  if(url.protocol!=='https:'&&url.protocol!=='http:')return null;
  let id:string|null=null;
  if(url.hostname==='youtu.be')id=url.pathname.slice(1);
  if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(url.hostname)){
   const [kind,part]=url.pathname.split('/').filter(Boolean);
   id=kind==='watch'?url.searchParams.get('v'):['shorts','embed','live'].includes(kind)?part:null;
  }
  return id&&/^[\w-]{11}$/.test(id)?id:null;
 }catch{return null;}
}
export function tappedTempo(times:readonly number[]):number|null {
 if(times.length<2)return null;
 const intervals=times.slice(1).map((time,index)=>time-times[index]);
 const average=intervals.reduce((sum,value)=>sum+value,0)/intervals.length;
 if(average<250||average>1500)return null;
 return Math.round(600000/average)/10;
}
export function beatZoom(time:number,bpm:number,intensity:number):number {
 // A short kick on the beat, then a quick release instead of a slow swell.
 const phase=((time*bpm/60)%1+1)%1;
 const release=Math.min(.18,60/bpm*.45);
 const remaining=Math.max(0,1-phase*60/bpm/release);
 return intensity*2*remaining*remaining;
}

/** Move beat phase without changing the tempo or the clip's playback position. */
export function shiftBeatOffset(offset:number,seconds:number,bpm:number):number {
 const beat=60/bpm;
 return ((offset+seconds)%beat+beat)%beat;
}

export type YouTubePlayer={playVideo():void;pauseVideo():void;seekTo(time:number,allowSeekAhead:boolean):void;getCurrentTime():number;destroy():void};
type PlayerEvent={target:YouTubePlayer};
type PlayerOptions={host:string;videoId:string;playerVars:Record<string,string|number>;events:{onReady(event:PlayerEvent):void;onStateChange(event:PlayerEvent&{data:number}):void;onError(event:{data:number}):void;onAutoplayBlocked():void}};
type YouTubeAPI={Player:new(element:HTMLElement,options:PlayerOptions)=>YouTubePlayer};
declare global {interface Window {YT?:YouTubeAPI;onYouTubeIframeAPIReady?:()=>void}}
let loading:Promise<YouTubeAPI>|undefined;
export function loadYouTubeAPI():Promise<YouTubeAPI>{
 if(window.YT?.Player)return Promise.resolve(window.YT);
 if(loading)return loading;
 loading=new Promise<YouTubeAPI>((resolve,reject)=>{
  const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.async=true;
  let settled=false;
  const previous=window.onYouTubeIframeAPIReady;
  const cleanup=()=>{clearTimeout(timer);if(window.onYouTubeIframeAPIReady===ready)window.onYouTubeIframeAPIReady=previous;};
  const fail=()=>{if(settled)return;settled=true;cleanup();script.remove();loading=undefined;reject(new Error('YouTube could not load. Check your connection or content blocker, then try again.'));};
  const ready=()=>{if(settled)return;if(!window.YT?.Player){fail();return;}settled=true;cleanup();resolve(window.YT);previous?.();};
  const timer=setTimeout(fail,15000);
  window.onYouTubeIframeAPIReady=ready;script.onerror=fail;document.head.append(script);
 });
 return loading;
}
