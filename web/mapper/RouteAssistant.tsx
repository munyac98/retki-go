import { useEffect, useRef, useState } from 'react';
import { useRouteEditor } from '@the-mapper/react';
import type { RouteDocument } from '@the-mapper/engine';
import { editor, root } from './host';
import { assistantRouteContext, compileAssistantChanges, describeAssistantChange, type AssistantProposal, type AssistantTurn } from './assistant-actions';

type Draft = { proposal: AssistantProposal; document: RouteDocument };
export function RouteAssistant() {
  const document = useRouteEditor(editor);
  const [prompt,setPrompt] = useState('');
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const [failed,setFailed] = useState(false);
  const [draft,setDraft] = useState<Draft | null>(null);
  const pending = useRef<AbortController | null>(null);
  const conversation = useRef<AssistantTurn[]>([]);
  const previous = useRef(document);

  useEffect(() => {
    if (previous.current !== document) {
      if (pending.current || draft) {
        pending.current?.abort(); pending.current = null;
        setBusy(false); setDraft(null);
        setMessage('The route changed. Review a fresh draft before applying.');
      }
      previous.current = document;
    }
  },[document,draft]);
  useEffect(() => () => pending.current?.abort(),[]);
  function cancel() { pending.current?.abort(); pending.current = null; setBusy(false); setDraft(null); }
  async function ask() {
    if (!prompt.trim()) return;
    cancel();
    const request = new AbortController();
    const base = editor.document;
    const requestText = prompt.trim();
    pending.current = request; setBusy(true); setFailed(false); setMessage('Preparing a draft…');
    try {
      const response = await fetch(root.dataset.assistantUrl!, {
        method:'POST',headers:{'Content-Type':'application/json'},signal:request.signal,
        body:JSON.stringify({prompt:requestText,context:{scope:'route',timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,route:assistantRouteContext(base),conversation:conversation.current}}),
      });
      const result: AssistantProposal & {error?:string} = await response.json();
      if (request.signal.aborted || pending.current !== request) return;
      if (!response.ok) throw new Error(result.error || 'Couldn’t prepare those changes.');
      if (editor.document !== base) throw new Error('The route changed. Ask again for the current route.');
      setMessage(result.message);
      conversation.current = [...conversation.current,{request:requestText,response:result.message}].slice(-4);
      if (result.changes?.length) {
        compileAssistantChanges(base,result.changes);
        setDraft({proposal:result,document:base});
      }
    } catch (error) {
      if (!request.signal.aborted) { setFailed(true); setMessage(error instanceof Error ? error.message : 'Couldn’t prepare those changes.'); }
    } finally {
      if (pending.current === request) { pending.current = null; setBusy(false); }
    }
  }
  function apply() {
    if (!draft) return;
    try {
      if (editor.document !== draft.document) throw new Error('The route changed. Review a fresh draft before applying.');
      const commands = compileAssistantChanges(editor.document,draft.proposal.changes);
      setDraft(null);
      editor.executeAll(commands);
      conversation.current = [];
      setMessage('Draft applied. Undo reverses the whole request; Save route keeps it.');
      setFailed(false);
    } catch (error) { setDraft(null); setFailed(true); setMessage(error instanceof Error ? error.message : 'Couldn’t apply this draft.'); }
  }
  return (
    <details className="control-group assistant-panel">
      <summary>Try AI · Edit this route</summary>
      <div className="control-body assistant-panel__body">
        <label htmlFor="assistant-route-prompt">What would you like to change?</label>
        <textarea id="assistant-route-prompt" rows={3} maxLength={2000} value={prompt}
          placeholder="Rename this option Easy loop, make it green, and add a regroup at 10 km."
          onChange={event => { cancel(); setPrompt(event.target.value); setMessage(''); }} />
        <p className="field-help">Names, variants, appearance, sections, stops and loop direction. Review each draft before applying.</p>
        <div className="assistant-actions">
          <button type="button" disabled={busy || !prompt.trim()} onClick={() => void ask()}>{busy ? 'Thinking…' : 'Review changes'}</button>
          {busy && <button type="button" onClick={() => { cancel(); setMessage('Cancelled. Nothing changed.'); }}>Cancel</button>}
          <button type="button" onClick={() => { cancel(); conversation.current = []; setPrompt(''); setMessage(''); }}>New request</button>
        </div>
        {message && <p role={failed ? 'alert' : 'status'}>{message}</p>}
        {draft && <div className="assistant-review">
          <h3>Proposed changes</h3>
          <ul>{draft.proposal.changes.map((change,index) => <li key={index}>{describeAssistantChange(change,draft.document)}</li>)}</ul>
          <div className="assistant-actions"><button type="button" onClick={apply}>Apply draft</button><button type="button" onClick={() => { setDraft(null); setMessage('Draft discarded.'); }}>Discard</button></div>
        </div>}
      </div>
    </details>
  );
}
