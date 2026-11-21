import {useLayoutEffect,useRef} from 'react';

export function NewRouteDialog({onCancel,onConfirm}:Readonly<{onCancel():void;onConfirm():void}>) {
 const dialog=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{
  const element=dialog.current;
  element?.showModal();
  return()=>element?.close();
 },[]);
 return <dialog ref={dialog} className="retki-new-route-dialog" aria-labelledby="new-route-title" aria-describedby="new-route-description"
  onCancel={event=>{event.preventDefault();onCancel();}}>
  <h2 id="new-route-title">Start a new route?</h2>
  <p id="new-route-description">Your unsaved changes will be discarded.</p>
  <div className="retki-new-route-dialog__actions">
   <button type="button" autoFocus onClick={onCancel}>Keep editing</button>
   <button type="button" className="retki-new-route-dialog__confirm" onClick={onConfirm}>Discard and start new</button>
  </div>
 </dialog>;
}
