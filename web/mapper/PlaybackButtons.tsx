import type {PlaybackRepeat} from './cursor-playback';
type Icon='play'|'pause'|'restart'|'once'|'loop';
function PlaybackIcon({name}:{name:Icon}){
 let shape;
 switch(name){
  case 'play':shape=<path d="m8 5 11 7-11 7Z" fill="currentColor" stroke="none"/>;break;
  case 'pause':shape=<><path d="M8 5v14M16 5v14" strokeWidth="3"/></>;break;
  case 'restart':shape=<><path d="M4 10a8 8 0 1 1 1 8"/><path d="M4 4v6h6"/></>;break;
  case 'once':shape=<><circle cx="12" cy="12" r="9"/><path d="m10 10 2-2v8m-2 0h4"/></>;break;
  case 'loop':shape=<path d="M12 12c-3-5-8-5-8 0s5 5 8 0 8-5 8 0-5 5-8 0Z"/>;break;
 }
 return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{shape}</svg>;
}
export function PlaybackButtons({playing,disabled=false,restartDisabled=false,repeat,onRepeatChange,onPlayPause,onRestart,subject='route',showRepeat=true}:{showRepeat?:boolean;playing:boolean;disabled?:boolean;restartDisabled?:boolean;repeat:PlaybackRepeat;onRepeatChange:(repeat:PlaybackRepeat)=>void;onPlayPause:()=>void;onRestart:()=>void;subject?:string}){
 const playLabel=`${playing?'Pause':'Play'} ${subject}`;
 return <div className="route-playback-controls" role="group" aria-label={`${subject} playback`}>
  <button type="button" className="route-playback-controls__play" aria-label={playLabel} title={playLabel} aria-pressed={playing} disabled={disabled} onClick={onPlayPause}><PlaybackIcon name={playing?'pause':'play'}/></button>
  <button type="button" aria-label={`Restart ${subject}`} title={`Restart ${subject}`} disabled={disabled||restartDisabled} onClick={onRestart}><PlaybackIcon name="restart"/></button>
  {showRepeat&&<><span className="route-playback-controls__separator" aria-hidden="true"/>
  <button type="button" aria-label="Play once" title="Play once" aria-pressed={repeat==='once'} onClick={()=>onRepeatChange('once')}><PlaybackIcon name="once"/></button>
  <button type="button" aria-label="Loop continuously" title="Loop continuously" aria-pressed={repeat==='loop'} onClick={()=>onRepeatChange('loop')}><PlaybackIcon name="loop"/></button></>}
 </div>;
}
