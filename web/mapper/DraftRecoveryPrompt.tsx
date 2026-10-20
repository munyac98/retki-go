import {useEffect, useRef} from 'react';

/** New-route recovery is a choice; the background editor stays empty until then. */
export function DraftRecoveryPrompt({name, error, onChoose, stale=false}: Readonly<{
 name: string; error?: string; stale?:boolean; onChoose(restore: boolean): void;
}>) {
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const element=dialog.current;element?.showModal();return()=>element?.close();},[]);
 return <dialog ref={dialog} className="retki-draft-recovery" aria-labelledby="draft-recovery-title" aria-describedby="draft-recovery-description" onCancel={event=>event.preventDefault()}>
  <h2 id="draft-recovery-title">{stale?"Saved route has changed":"Unfinished route found"}</h2>
  <p id="draft-recovery-description">{stale?'There are local edits based on an older saved version. Restore them to export or save as a new route; the latest saved route will stay untouched.':<>You have an unfinished route on this device{name && name!=='Untitled route' ? `: ${name}` : ''}. Restore it, or discard the draft and start with an empty map.</>}</p>
  {error&&<p role="alert">{error}</p>}
  <div><button type="button" autoFocus onClick={()=>onChoose(true)}>Restore draft</button><button type="button" onClick={()=>onChoose(false)}>{stale?"Use latest saved route":"Start fresh"}</button></div>
 </dialog>;
}
