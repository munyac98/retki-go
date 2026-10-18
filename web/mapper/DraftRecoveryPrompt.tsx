import {useEffect, useRef} from 'react';

/** New-route recovery is a choice; the background editor stays empty until then. */
export function DraftRecoveryPrompt({name, error, onChoose}: Readonly<{
 name: string; error?: string; onChoose(restore: boolean): void;
}>) {
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const element=dialog.current;element?.showModal();return()=>element?.close();},[]);
 return <dialog ref={dialog} className="retki-draft-recovery" aria-labelledby="draft-recovery-title" aria-describedby="draft-recovery-description" onCancel={event=>event.preventDefault()}>
  <h2 id="draft-recovery-title">Unfinished route found</h2>
  <p id="draft-recovery-description">You have an unfinished route on this device{name && name!=='Untitled route' ? `: ${name}` : ''}. Restore it, or discard the draft and start with an empty map.</p>
  {error&&<p role="alert">{error}</p>}
  <div><button type="button" autoFocus onClick={()=>onChoose(true)}>Restore draft</button><button type="button" onClick={()=>onChoose(false)}>Start fresh</button></div>
 </dialog>;
}
