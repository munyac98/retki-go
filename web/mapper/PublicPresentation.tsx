import {useCallback,useEffect,useRef,useState} from 'react';
import type {Map} from 'mapbox-gl';
import {createCursorPlayback} from './cursor-playback';
import {createBeatCamera} from './beat-camera';
import {RouteMusic,type MusicControls} from './RouteMusic';
import type {PresentationSettings} from './presentation-settings';
import type {PlaybackControls} from './MemeMode';
type Point={lng:number;lat:number};
/** Public visitors view the creator's saved presentation; no preference store or editing UI. */
export function PublicPresentation({points,settings,getMap,onPoint,onPlaying,onControls,musicEnabled=false}:{musicEnabled?:boolean;points:readonly Point[];settings:PresentationSettings;getMap:()=>Map|null;onPoint:(point:Point|null)=>void;onPlaying:(playing:boolean)=>void;onControls:(controls:PlaybackControls|null)=>void}){
 const [withMusic,setWithMusic]=useState(false);
 const music=useRef<MusicControls|null>(null),player=useRef<ReturnType<typeof createCursorPlayback>|null>(null);
 const playing=useRef(false),fromMusic=useRef(false),musicRequested=useRef(false);
 const pause=useCallback(()=>{music.current?.pause();player.current?.pause();},[]);
 useEffect(()=>{
  if(!settings.enabled)return;
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  let camera:ReturnType<typeof createBeatCamera>|null=null,interrupted=false;
  const playback=createCursorPlayback(points,point=>{
   onPoint(point);
   if(!musicEnabled||!point||!playing.current||!music.current||interrupted)return;
   const map=getMap();
   if(!camera&&map)camera=createBeatCamera(map,()=>{interrupted=true;});
   camera?.show(point,music.current.time()-settings.beatOffset,settings.bpm,settings.intensity);
  },value=>{
   playing.current=value;onPlaying(value);
   if(!value){if(!fromMusic.current)music.current?.pause();camera?.reset();}
  });
  player.current=playback;playback.setSpeed(settings.speed);playback.setRepeat(settings.repeat);onControls({pause});
  const motion=()=>{if(media.matches)pause();else if(!document.hidden&&!musicRequested.current&&!playback.finished)playback.play();};
  const visibility=()=>{if(document.hidden)pause();else if(!media.matches&&!musicRequested.current&&!playback.finished)playback.play();};
  media.addEventListener('change',motion);document.addEventListener('visibilitychange',visibility);
  playback.restart();
  if(!media.matches&&!document.hidden&&!musicRequested.current&&!playback.finished)playback.play();
  return ()=>{playback.destroy();camera?.destroy();player.current=null;onControls(null);media.removeEventListener('change',motion);document.removeEventListener('visibilitychange',visibility);};
 },[points,settings,getMap,onPoint,onPlaying,onControls,pause,musicEnabled]);
 const ready=useCallback((controls:MusicControls|null)=>{music.current=controls;if(controls)controls.play();},[]);
 const musicPlaying=useCallback((value:boolean)=>{
  fromMusic.current=true;
  try{if(value&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)player.current?.play();else player.current?.pause();}
  finally{fromMusic.current=false;}
 },[]);
 if(!musicEnabled||!settings.enabled||!settings.music)return null;
 return <div className="route-presentation">
  {!withMusic?<button type="button" onClick={()=>{pause();player.current?.restart();musicRequested.current=true;setWithMusic(true);}}>Play with music</button>:<RouteMusic readOnly initialClip={settings.music} onReady={ready} onPlaying={musicPlaying}/>}
 </div>;
}
