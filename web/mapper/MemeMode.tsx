import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {cursorChoices,cursorArtwork,readCursorChoice,setCursorChoice,subscribeCursorChoice} from './route-cursor';

import {createCursorPlayback} from './cursor-playback';

type Point={lng:number;lat:number};
export function MemeMode({points,onPoint,onPlaying}:{points:readonly Point[];onPoint:(point:Point|null)=>void;onPlaying:(playing:boolean)=>void}){
 const [playing,setPlaying]=useState(false);
 const [available,setAvailable]=useState(false);
 const playback=useRef<ReturnType<typeof createCursorPlayback>|null>(null);
 useEffect(()=>{
  const player=createCursorPlayback(points,onPoint,value=>{setPlaying(value);onPlaying(value);});
  playback.current=player;setAvailable(player.available);
  const hidden=()=>{if(document.hidden)player.pause();};
  document.addEventListener('visibilitychange',hidden);
  return ()=>{player.destroy();playback.current=null;document.removeEventListener('visibilitychange',hidden);};
 },[points,onPoint,onPlaying]);
 const selected=useSyncExternalStore(subscribeCursorChoice,readCursorChoice,()=> 'dot' as const);
 return <details className="control-group route-cursor-picker" onToggle={event=>{if(!event.currentTarget.open)playback.current?.pause();}}>
  <summary>Meme mode <small>Experiment</small></summary>
  <div className="control-body">
   <p className="control-hint">Pick who follows the route as you move over the map or elevation profile. Only changes your view.</p>
   <div className="route-cursor-picker__playback">
    <button type="button" disabled={!available} aria-pressed={playing} onClick={()=>playing?playback.current?.pause():playback.current?.play()}>{playing?'Pause':'Play route'}</button>
    <button type="button" disabled={!available} onClick={()=>playback.current?.restart()}>Restart</button>
   </div>
   <p className="control-hint">{available?'Loops the full route once a minute. Pause to inspect it yourself.':'Draw or import a route to play it.'}</p>
   <fieldset><legend className="visually-hidden">Moving route marker</legend>
    <div className="route-cursor-picker__choices">{cursorChoices.map(choice=><label key={choice.id}>
     <input type="radio" name="route-cursor" value={choice.id} checked={selected===choice.id} onChange={()=>setCursorChoice(choice.id)}/>
     <span className="route-cursor-picker__art" aria-hidden="true" dangerouslySetInnerHTML={{__html:cursorArtwork(choice.id,false)}}/>
     <span>{choice.label}</span>
    </label>)}</div>
   </fieldset>
   <small className="control-hint">Animal artwork from <a href="https://github.com/tonybaloney/vscode-pets#credits" target="_blank" rel="noopener noreferrer">VS Code Pets</a>.</small>
  </div>
 </details>;
}
