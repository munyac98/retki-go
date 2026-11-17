import {useSyncExternalStore} from 'react';
import {cursorChoices,cursorArtwork,readCursorChoice,setCursorChoice,subscribeCursorChoice} from './route-cursor';

export function MemeMode(){
 const selected=useSyncExternalStore(subscribeCursorChoice,readCursorChoice,()=> 'dot' as const);
 return <details className="control-group route-cursor-picker">
  <summary>Meme mode <small>Experiment</small></summary>
  <div className="control-body">
   <p className="control-hint">Pick who follows the route as you move over the map or elevation profile. Only changes your view.</p>
   <fieldset><legend className="visually-hidden">Moving route marker</legend>
    <div className="route-cursor-picker__choices">{cursorChoices.map(choice=><label key={choice.id}>
     <input type="radio" name="route-cursor" value={choice.id} checked={selected===choice.id} onChange={()=>setCursorChoice(choice.id)}/>
     <span className="route-cursor-picker__art" aria-hidden="true" dangerouslySetInnerHTML={{__html:cursorArtwork(choice.id,false)}}/>
     <span>{choice.label}</span>
    </label>)}</div>
   </fieldset>
   <small className="control-hint">Duck and snail artwork from <a href="https://github.com/tonybaloney/vscode-pets#credits" target="_blank" rel="noopener noreferrer">VS Code Pets</a>.</small>
  </div>
 </details>;
}
