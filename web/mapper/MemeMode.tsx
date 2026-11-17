import {PlaybackButtons} from './PlaybackButtons';
import type {PlaybackRepeat} from './cursor-playback';
import {PaceComparison} from './PaceComparison';
import type {PaceSplit} from './pace-comparison';
import {defaultPresentation,savedCustomCursor,restoreCustomCursor,type PresentationSettings} from './presentation-settings';
import {readCustomCursor,replaceCustomCursor,subscribeCustomCursor} from './custom-cursor';
import type {MusicClip} from './route-music';
import {CustomCursorPicker} from './CustomCursorPicker';
import {useCallback,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {cursorChoices,cursorArtwork,readCursorChoice,setCursorChoice,subscribeCursorChoice} from './route-cursor';

import {createCursorPlayback} from './cursor-playback';
import {RouteMusic,type MusicControls} from './RouteMusic';
import {createBeatCamera} from './beat-camera';
import {tappedTempo,shiftBeatOffset} from './route-music';
import type {Map} from 'mapbox-gl';

export type PlaybackControls={pause():void};
type Point={lng:number;lat:number};
export function MemeMode({points,onPoint,onPlaying,getMap,onControls,presentation,onPresentationChange,musicEnabled=false,comparisonSplits,fitPadding}:{fitPadding?:()=>{top:number;bottom:number;left:number;right:number};comparisonSplits?:readonly PaceSplit[];musicEnabled?:boolean;presentation?:PresentationSettings;onPresentationChange?:(settings:PresentationSettings)=>void;onControls?:(controls:PlaybackControls|null)=>void;getMap:()=>Map|null;points:readonly Point[];onPoint:(point:Point|null)=>void;onPlaying:(playing:boolean)=>void}){
 const [initial]=useState(()=>presentation??defaultPresentation);
 const [hydrated,setHydrated]=useState(false),[enabled,setEnabled]=useState(initial.enabled);
 const [repeat,setRepeat]=useState<PlaybackRepeat>(initial.repeat);
 const [clip,setClip]=useState<MusicClip|null>(initial.music);
 const [offset,setOffset]=useState(initial.beatOffset);
 const custom=useSyncExternalStore(subscribeCustomCursor,readCustomCursor,()=>null);
 const [playing,setPlaying]=useState(false);
 const [available,setAvailable]=useState(false);
 const [speed,setSpeed]=useState(initial.speed),[tempo,setTempo]=useState(String(initial.bpm)),[intensity,setIntensity]=useState(initial.intensity);
 const bpm=Math.max(40,Math.min(240,Number(tempo)||128));
 const [musicReady,setMusicReady]=useState(false);
 const music=useRef<MusicControls|null>(null),camera=useRef<ReturnType<typeof createBeatCamera>|null>(null);
 const taps=useRef<number[]>([]);
 const beatOffset=useRef(initial.beatOffset);
 const settings=useRef({speed,bpm,intensity,repeat});settings.current={speed,bpm,intensity,repeat};
 const isPlaying=useRef(false),fromMusic=useRef(false);
 const playback=useRef<ReturnType<typeof createCursorPlayback>|null>(null);
 const comparison=useRef<PlaybackControls|null>(null);
 const comparisonPlaying=useRef(false);
 const setComparisonPlaying=useCallback((value:boolean)=>{comparisonPlaying.current=value;onPlaying(value||isPlaying.current);},[onPlaying]);
 const setComparisonControls=useCallback((controls:PlaybackControls|null)=>{comparison.current=controls;},[]);
 const pauseAll=useCallback(()=>{music.current?.pause();playback.current?.pause();comparison.current?.pause();},[]);
 useEffect(()=>{onControls?.({pause:pauseAll});return ()=>onControls?.(null);},[pauseAll,onControls]);
 useEffect(()=>{
  let beatCamera:ReturnType<typeof createBeatCamera>|null=null;
  const cameraForMap=()=>{
   const map=getMap();
   if(!beatCamera&&map){beatCamera=createBeatCamera(map,pauseAll);camera.current=beatCamera;}
   return beatCamera;
  };
  const player=createCursorPlayback(points,point=>{
   onPoint(point);
   if(musicEnabled&&point&&isPlaying.current&&music.current)cameraForMap()?.show(point,music.current.time()-beatOffset.current,settings.current.bpm,settings.current.intensity);
  },value=>{
   isPlaying.current=value;setPlaying(value);onPlaying(value||comparisonPlaying.current);
   if(!value){if(!fromMusic.current)music.current?.pause();beatCamera?.reset();}
  });
  player.setSpeed(settings.current.speed);player.setRepeat(settings.current.repeat);
  playback.current=player;setAvailable(player.available);
  const hidden=()=>{if(document.hidden)pauseAll();};
  document.addEventListener('visibilitychange',hidden);
  return ()=>{player.destroy();beatCamera?.destroy();camera.current=null;playback.current=null;document.removeEventListener('visibilitychange',hidden);};
 },[points,onPoint,onPlaying,getMap,pauseAll,musicEnabled]);
 useEffect(()=>{playback.current?.setSpeed(speed);},[speed]);
 useEffect(()=>{playback.current?.setRepeat(repeat);},[repeat]);
 useEffect(()=>{if(intensity===0)camera.current?.reset();},[intensity]);
 const ready=useCallback((controls:MusicControls|null)=>{playback.current?.pause();music.current=controls;setMusicReady(!!controls);},[]);
 const musicPlaying=useCallback((value:boolean)=>{fromMusic.current=true;try{if(value)playback.current?.play();else playback.current?.pause();}finally{fromMusic.current=false;}},[]);
 function tapBeat(){
  const now=performance.now(),previous=taps.current.at(-1);
  beatOffset.current=Math.min(120,music.current?.time()??0);setOffset(beatOffset.current);
  if(previous===undefined||now-previous>=2000)taps.current=[];
  taps.current=[...taps.current.slice(-7),now];
  const detected=tappedTempo(taps.current);
  if(detected)setTempo(String(detected));
 }
 function nudgeBeat(seconds:number){
  const next=shiftBeatOffset(beatOffset.current,seconds,bpm);
  beatOffset.current=next;setOffset(next);
 }
 const selected=useSyncExternalStore(subscribeCursorChoice,readCursorChoice,()=> 'dot' as const);
 useEffect(()=>{replaceCustomCursor(restoreCustomCursor(initial.custom));setCursorChoice(initial.cursor);setHydrated(true);},[initial]);
 useEffect(()=>{
  if(!hydrated)return;
  onPresentationChange?.({version:1,enabled,repeat,cursor:selected,speed,bpm,intensity,beatOffset:offset,music:clip,custom:savedCustomCursor(custom)});
 },[hydrated,enabled,repeat,selected,speed,bpm,intensity,offset,clip,custom,onPresentationChange]);
 return <details className="control-group route-cursor-picker" onToggle={event=>{if(!event.currentTarget.open)pauseAll();}}>
  <summary>Meme mode <small>Experiment</small></summary>
  <div className="control-body">
   <p className="control-hint">Choose how this route looks when shared. Save the route to update its public presentation.</p>
   <label className="route-custom-cursor__checkbox"><input type="checkbox" checked={enabled} onChange={event=>setEnabled(event.target.checked)}/>Show this presentation on the public page</label>
   <PlaybackButtons playing={playing} disabled={!available} repeat={repeat} onRepeatChange={setRepeat} onPlayPause={()=>{if(playing)playback.current?.pause();else if(music.current)music.current.play();else playback.current?.play();}} onRestart={()=>{playback.current?.restart();music.current?.restart();}}/>
   <p className="control-hint">{available?`One lap in ${Math.round(60/speed)} seconds. ${repeat==='loop'?'Loops until paused.':'Stops at the finish.'}`:'Draw or import a route to play it.'}</p>
   <label className="route-music__slider">Playback speed <output>{speed}×</output><input aria-label="Playback speed" type="range" min=".5" max="16" step=".5" value={speed} onChange={event=>setSpeed(Number(event.target.value))}/></label>
   <PaceComparison onPlaying={setComparisonPlaying} fitPadding={fitPadding} points={points} getMap={getMap} splits={comparisonSplits} onControls={setComparisonControls} onStart={()=>{pauseAll();onPoint(null);}}/>
   {musicEnabled&&<RouteMusic initialClip={initial.music} onClipChange={setClip} onReady={ready} onPlaying={musicPlaying}/>}
   {musicEnabled&&musicReady&&<div className="route-music__settings">
    <div className="route-music__row">
     <label>Tempo (BPM)<input type="number" min="40" max="240" step=".1" value={tempo} onChange={event=>setTempo(event.target.value)} onBlur={()=>setTempo(String(bpm))}/></label>
     <button type="button" onClick={tapBeat}>Tap beat</button>
    </div>
    <label className="route-music__slider">Camera pulse <output>{intensity===0?'Off':`${Math.round(intensity/.6*100)}%`}</output><input aria-label="Camera pulse intensity" type="range" min="0" max=".6" step=".05" value={intensity} onChange={event=>setIntensity(Number(event.target.value))}/></label>
    <div className="route-music__row" role="group" aria-label="Adjust beat timing">
     <button type="button" onClick={()=>nudgeBeat(-.025)}>25 ms earlier</button>
     <button type="button" onClick={()=>nudgeBeat(.025)}>25 ms later</button>
    </div>
    <p className="control-hint">Set the tempo, then tap on the beat to align it. Use the timing buttons to fine-tune. This follows your tempo, not automatic audio detection. Reduced motion disables camera movement; dragging pauses the preview.</p>
   </div>}
   <fieldset><legend className="visually-hidden">Moving route marker</legend>
    <div className="route-cursor-picker__choices">{cursorChoices.map(choice=><label key={choice.id}>
     <input type="radio" name="route-cursor" value={choice.id} checked={selected===choice.id} onChange={()=>setCursorChoice(choice.id)}/>
     <span className="route-cursor-picker__art" aria-hidden="true" dangerouslySetInnerHTML={{__html:cursorArtwork(choice.id,false)}}/>
     <span>{choice.label}</span>
    </label>)}</div>
   </fieldset>
   <CustomCursorPicker selected={selected}/>
   <small className="control-hint">Animal artwork from <a href="https://github.com/tonybaloney/vscode-pets#credits" target="_blank" rel="noopener noreferrer">VS Code Pets</a>.</small>
  </div>
 </details>;
}
