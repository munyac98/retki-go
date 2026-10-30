import { useEffect, useRef, useState } from 'react';
import { useRouteEditor } from '@the-mapper/react';
import type { RouteDocument } from '@the-mapper/engine';
import { editor, root, createRoutingProvider } from './host';
import { assistantRouteContext, compileAssistantChanges, prepareAssistantReturnLegs, describeAssistantChange, isPlaceChange, type ResolvedPlaces, type AssistantProposal, type AssistantTurn } from './assistant-actions';

import { AssistantPlacePicker } from './AssistantPlacePicker';

type Draft = { proposal: AssistantProposal; document: RouteDocument };
export function RouteAssistant() {
  const document = useRouteEditor(editor);
  const [prompt,setPrompt] = useState('');
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const [question,setQuestion] = useState('');
  const [deferred,setDeferred] = useState<string[]>([]);
  const [failed,setFailed] = useState(false);
  const [places,setPlaces] = useState<ResolvedPlaces>({});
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
      if (previous.current.activeVariantId !== document.activeVariantId) {
        conversation.current = []; setQuestion(''); setDeferred([]);
      }
      previous.current = document;
    }
  },[document,draft]);
  useEffect(() => () => pending.current?.abort(),[]);
  function cancel() { pending.current?.abort(); pending.current = null; setBusy(false); }
  const needsPlace = !!draft?.proposal.changes.some((change,index) => isPlaceChange(change) && !places[index]);
  async function apply() {
    if (!draft) return;
    if (needsPlace) { setMessage('Choose a place from the search results first.'); return; }
    const request = new AbortController();
    pending.current = request; setBusy(true);
    try {
      if (editor.document !== draft.document) throw new Error('The route changed. Review a fresh draft before applying.');
      if (draft.proposal.changes.some(c => c.type === 'route.closeLoop')) setMessage('Calculating return legs…');
      const legs = await prepareAssistantReturnLegs(draft.document,draft.proposal.changes,async (doc,points,signal) => {
        const result = await createRoutingProvider(doc).route({waypoints:points},{signal});
        const leg = result.routes[0]?.legs[0];
        if (!leg) throw new Error('No cycling return leg could be found. Nothing changed.');
        return leg;
      },request.signal);
      if (request.signal.aborted) return;
      if (editor.document !== draft.document) throw new Error('The route changed while calculating. Review a fresh draft.');
      const commands = compileAssistantChanges(editor.document,draft.proposal.changes,places,legs);
      const descriptions = draft.proposal.changes.map((c,index) => describeAssistantChange(c,draft.document,places[index]));
      setDraft(null); pending.current = null;
      editor.executeAll(commands);
      const remaining = !!question || deferred.length > 0;
      if (remaining) {
        // Keep the unresolved request, with an explicit record of what was applied.
        const last = conversation.current.at(-1);
        if (last) last.response = `Applied: ${descriptions.join('; ')}. Still pending: ${question || deferred.join('; ')}`.slice(0,600);
      } else conversation.current = [];
      setMessage(remaining ? 'Ready changes applied. Unresolved items remain below. Undo reverses these edits; Save route keeps them.' : 'Changes applied. Undo reverses the whole request; Save route keeps it.');
      setFailed(false); setPrompt('');
    } catch (error) { if (!request.signal.aborted) { setDraft(null); setFailed(true); setMessage(error instanceof Error ? error.message : 'Couldn’t apply this draft.'); } }
    finally { if (pending.current === request) pending.current = null; setBusy(false); }
  }
  async function ask() {
    if (!prompt.trim()) return;
    // Accepting a visible proposal is a local action, not another paid model call.
    if (draft && /^(yes|yes please|apply|apply it|do it|go ahead)[.!]?$/i.test(prompt.trim())) { apply(); return; }
    cancel(); setDraft(null); setPlaces({});
    const request = new AbortController();
    const base = editor.document;
    const requestText = prompt.trim();
    pending.current = request; setBusy(true); setFailed(false); setMessage('Preparing changes…');
    try {
      const response = await fetch(root.dataset.assistantUrl!, {
        method:'POST',headers:{'Content-Type':'application/json'},signal:request.signal,
        body:JSON.stringify({prompt:requestText,context:{scope:'route',timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,route:assistantRouteContext(base),conversation:conversation.current}}),
      });
      const result: AssistantProposal & {error?:string} = await response.json();
      if (request.signal.aborted || pending.current !== request) return;
      if (!response.ok) throw new Error(result.error || 'Couldn’t prepare those changes.');
      if (editor.document !== base) throw new Error('The route changed. Ask again for the current route.');
      const nextQuestion = result.question || (!result.changes?.length ? result.message : '');
      setMessage(nextQuestion === result.message ? '' : result.message); setQuestion(nextQuestion); setDeferred(result.deferred || []);
      conversation.current = [...conversation.current,{request:requestText,response:[result.message,result.question,...(result.deferred || [])].filter(Boolean).join(' ').slice(0,600)}].slice(-4);
      if (result.changes?.length) {
        const ready = result.changes.filter(change => !isPlaceChange(change));
        if (ready.length) compileAssistantChanges(base,ready);
        setDraft({proposal:result,document:base});
      }
      if (nextQuestion) setPrompt('');
    } catch (error) {
      if (!request.signal.aborted) { setFailed(true); setMessage(error instanceof Error ? error.message : 'Couldn’t prepare those changes.'); }
    } finally {
      if (pending.current === request) { pending.current = null; setBusy(false); }
    }
  }
  return (
    <details className="control-group assistant-panel">
      <summary>Try AI · Edit this route</summary>
      <div className="control-body assistant-panel__body">
        {message && <p role={failed ? 'alert' : 'status'}>{message}</p>}
        {draft && <div className="assistant-review">
          <h3>{question || deferred.length ? 'Ready to apply' : 'Proposed changes'}</h3>
          <ul>{draft.proposal.changes.map((change,index) => <li key={index}>{describeAssistantChange(change,draft.document,places[index])}{isPlaceChange(change) && <AssistantPlacePicker change={change} document={draft.document} selected={places[index]} onSelect={place => setPlaces(current => { const next = {...current}; if (place) next[index] = place; else delete next[index]; return next; })} />}</li>)}</ul>
          <p className="field-help">{needsPlace ? 'Choose a matching place before applying.' : 'Applying recalculates the route. Save route keeps your changes.'}</p>
          <div className="assistant-actions"><button type="button" disabled={needsPlace || busy} onClick={() => void apply()}>{question || deferred.length ? 'Apply ready changes' : 'Apply changes'}</button><button type="button" onClick={() => { cancel(); setDraft(null); setMessage('Proposal discarded.'); }}>Discard</button></div>
        </div>}
        {deferred.length > 0 && <div className="assistant-review"><h3>Still to resolve</h3><ul>{deferred.map((part,index) => <li key={index}>{part}</li>)}</ul></div>}
        {question && <p className="assistant-question">{question}</p>}
        <label htmlFor="assistant-route-prompt">{question ? 'Your answer' : 'What would you like to change?'}</label>
        <textarea id="assistant-route-prompt" rows={3} maxLength={2000} value={prompt}
          placeholder={question ? 'Answer here, or accept the ready changes above.' : 'Make it red, change the circuit to 10 laps, and finish where I started.'}
          onChange={event => { cancel(); setPrompt(event.target.value); if (!question && !draft) setMessage(''); }} />
        <p className="field-help">Review and apply here. Undo reverses the edits; Save route keeps them.</p>
        <div className="assistant-actions">
          <button type="button" disabled={busy || !prompt.trim()} onClick={() => void ask()}>{busy ? 'Thinking…' : question ? 'Continue' : 'Review changes'}</button>
          {busy && <button type="button" onClick={() => { cancel(); setMessage('Cancelled. Nothing changed.'); }}>Cancel</button>}
          <button type="button" onClick={() => { cancel(); setDraft(null); conversation.current = []; setPrompt(''); setMessage(''); setQuestion(''); setDeferred([]); }}>New request</button>
        </div>
      </div>
    </details>
  );
}
