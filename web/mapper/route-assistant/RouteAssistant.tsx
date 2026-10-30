import { useEffect, useRef, useState } from 'react';
import { useRouteEditor } from '@the-mapper/react';
import type { RouteDocument } from '@the-mapper/engine';
import { editor, root, createRoutingProvider, currentRideType, getEditRevision } from '../host';
import { assistantRouteContext, compileAssistantChanges, prepareAssistantReturnLegs, describeAssistantChange, isPlaceChange, type ResolvedPlaces, type AssistantProposal, type AssistantTurn } from './assistant-actions';

import {TripPlanReview} from './TripPlanReview';
import {tripPlan,defaultTrip,validTrip,planningFromDocument,type TripPlan,type ConfirmedPlaces} from './trip-plan';
import type {PlannedRide} from './ride-plan';
import { AssistantPlacePicker } from './AssistantPlacePicker';

type Draft = { proposal: AssistantProposal; document: RouteDocument; revision:number };
const boundedReply = (text:string) => new TextDecoder().decode(new TextEncoder().encode(text).slice(0,600),{stream:true});
export function RouteAssistant({onPreview}:{onPreview(points:PlannedRide['points']|undefined,restore?:boolean):void}) {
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
  const previousRevision=useRef(getEditRevision());
  const planning=useRef<TripPlan|null>(planningFromDocument(document));
  const candidate=useRef<PlannedRide|null>(null);
  const confirmed=useRef<ConfirmedPlaces>(new Map());
  const planChange=draft?.proposal.changes.find(change=>change.type==='route.plan');

  useEffect(() => {
    if (previous.current !== document) {
      const edited=previousRevision.current!==getEditRevision();
      previousRevision.current=getEditRevision();
      if (edited && (pending.current || draft)) {
        pending.current?.abort(); pending.current = null;
        setBusy(false); setDraft(null);
        setMessage('The route changed. Review a fresh draft before applying.');
      }
      if(edited)candidate.current=null;
      if (previous.current.activeVariantId !== document.activeVariantId) {
        planning.current=planningFromDocument(document);
      }
      previous.current = document;
    }
  },[document,draft]);
  useEffect(() => () => pending.current?.abort(),[]);
  function cancel() { pending.current?.abort(); pending.current = null; setBusy(false); }
  const needsPlace = !!draft?.proposal.changes.some((change,index) => isPlaceChange(change) && !places[index]);
  async function apply() {
    if (!draft || planChange) return;
    if (needsPlace) { setMessage('Choose a place from the search results first.'); return; }
    const request = new AbortController();
    pending.current = request; setBusy(true);
    try {
      if (getEditRevision() !== draft.revision) throw new Error('The route changed. Review a fresh draft before applying.');
      if (draft.proposal.changes.some(c => c.type === 'route.closeLoop')) setMessage('Calculating return legs…');
      const legs = await prepareAssistantReturnLegs(editor.document,draft.proposal.changes,async (doc,points,signal) => {
        const result = await createRoutingProvider(doc).route({waypoints:points},{signal});
        const leg = result.routes[0]?.legs[0];
        if (!leg) throw new Error('No cycling return leg could be found. Nothing changed.');
        return leg;
      },request.signal);
      if (request.signal.aborted) return;
      if (getEditRevision() !== draft.revision) throw new Error('The route changed while calculating. Review a fresh draft.');
      const commands = compileAssistantChanges(editor.document,draft.proposal.changes,places,legs);
      const descriptions = draft.proposal.changes.map((c,index) => describeAssistantChange(c,draft.document,places[index]));
      setDraft(null); pending.current = null;
      editor.executeAll(commands);
      const remaining = !!question || deferred.length > 0;
      const last = conversation.current.at(-1);
      if (last) last.response = boundedReply(`${remaining ? `Still pending: ${question || deferred.join('; ')}. ` : ''}Applied: ${descriptions.join('; ')}.`);
      setMessage(remaining ? 'Ready changes applied. Unresolved items remain below. Undo reverses these edits; Save route keeps them.' : 'Changes applied. Undo reverses the whole request; Save route keeps it.');
      setFailed(false); setPrompt('');
    } catch (error) { if (!request.signal.aborted) { setDraft(null); setFailed(true); setMessage(error instanceof Error ? error.message : 'Couldn’t apply this draft.'); } }
    finally { if (pending.current === request) pending.current = null; setBusy(false); }
  }
  function planApplied(){
    setDraft(null);
    const remaining=!!question||deferred.length>0;
    setMessage(remaining?'Route option added. Other requested changes remain below. Save route keeps it.':'Route option added. Undo reverses it; Save route keeps it.');
    setPrompt('');
    const last=conversation.current.at(-1);
    if(last)last.response=boundedReply((remaining?'Still pending: '+(question||deferred.join('; '))+'. ':'')+'Applied planned route.');
  }
  function newRequest(){
    cancel();setDraft(null);conversation.current=[];setPrompt('');setMessage('');setQuestion('');setDeferred([]);
    planning.current=null;candidate.current=null;confirmed.current.clear();
  }
  function manualPlan(){
    newRequest();
    const intent=defaultTrip(editor.document.waypoints.length>0);
    planning.current=intent;
    setDraft({document:editor.document,revision:getEditRevision(),proposal:{message:'',changes:[{type:'route.plan',values:{...intent}}]}});
  }
  async function ask() {
    if (!prompt.trim()) return;
    // Accepting a visible proposal is a local action, not another paid model call.
    if (draft && !question && !deferred.length && /^(yes|yes please|apply|apply it|do it|go ahead)[.!]?$/i.test(prompt.trim())) { if(planChange){setMessage('Choose matching places, find routes, then use the route preview to accept.');return} apply(); return; }
    // Keep the current requirements and map preview while a refinement is
    // pending. A provider error must not erase a usable plan.
    cancel();
    const request = new AbortController();
    const base = editor.document;
    const revision=getEditRevision();
    const requestText = prompt.trim();
    pending.current = request; setBusy(true); setFailed(false); setMessage('Preparing changes…');
    try {
      const response = await fetch(root.dataset.assistantUrl!, {
        method:'POST',headers:{'Content-Type':'application/json'},signal:request.signal,
        body:JSON.stringify({prompt:requestText,context:{scope:'route',timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,route:{...assistantRouteContext(base),rideType:currentRideType(base)},conversation:conversation.current,...(planning.current&&validTrip(planning.current,base.waypoints.length>0)?{planning:planning.current}:{}),...(candidate.current?{preview:{distanceKm:candidate.current.distanceMeters/1000,elevationM:candidate.current.elevationGainMeters}}:{})}}),
      });
      const result: AssistantProposal & {error?:string} = await response.json();
      if (request.signal.aborted || pending.current !== request) return;
      if (!response.ok) throw new Error(result.error || 'Couldn’t prepare those changes.');
      if (getEditRevision() !== revision) throw new Error('The route changed. Ask again for the current route.');
      const nextQuestion = result.question || (!result.changes?.length ? result.message : '');
      setMessage(nextQuestion === result.message ? '' : result.message); setQuestion(nextQuestion); setDeferred(result.deferred || []);
      const turns = [...conversation.current,{request:requestText,response:boundedReply([result.question,result.message,...(result.deferred || [])].filter(Boolean).join(' '))}];
      if (turns.length > 4) turns.splice(1, turns.length - 4);
      conversation.current = turns;
      if (result.changes?.length) {
        const ready = result.changes.filter(change => !isPlaceChange(change)&&change.type!=='route.plan');
        if (ready.length) compileAssistantChanges(base,ready);
        const plan=result.changes.find(change=>change.type==='route.plan');
        if(plan)planning.current=tripPlan(plan.values);
        setPlaces({});
        setDraft({proposal:result,document:editor.document,revision});
      }
      setPrompt('');
    } catch (error) {
      if (!request.signal.aborted) { setFailed(true); setMessage((error instanceof Error ? error.message : 'Couldn’t prepare those changes.') + (draft ? ' Your previous proposal is unchanged.' : '')); }
    } finally {
      if (pending.current === request) { pending.current = null; setBusy(false); }
    }
  }
  return (
    <details className="control-group assistant-panel">
      <summary>Plan or edit a ride</summary>
      <div className="control-body assistant-panel__body">
        {message && <p role={failed ? 'alert' : 'status'}>{message}</p>}
        {draft && planChange && <TripPlanReview key={JSON.stringify(planChange.values)} disabled={busy} intent={tripPlan(planChange.values)} places={confirmed.current} previousPoints={candidate.current?.points} onPreview={onPreview} onIntent={intent=>{planning.current=intent}} onCandidate={route=>{candidate.current=route}} onApplied={planApplied}/>}
        {draft && !planChange && <div className="assistant-review">
          <h3>{question || deferred.length ? 'Ready to apply' : 'Proposed changes'}</h3>
          <ul>{draft.proposal.changes.map((change,index) => <li key={index}>{describeAssistantChange(change,draft.document,places[index])}{isPlaceChange(change) && <AssistantPlacePicker change={change} document={draft.document} selected={places[index]} onSelect={place => setPlaces(current => { const next = {...current}; if (place) next[index] = place; else delete next[index]; return next; })} />}</li>)}</ul>
          <p className="field-help">{needsPlace ? 'Choose a matching place before applying.' : 'Applying recalculates the route. Save route keeps your changes.'}</p>
          <div className="assistant-actions"><button type="button" disabled={needsPlace || busy} onClick={() => void apply()}>{question || deferred.length ? 'Apply ready changes' : 'Apply changes'}</button><button type="button" onClick={() => { cancel(); setDraft(null); setMessage('Proposal discarded.'); }}>Discard</button></div>
        </div>}
        {deferred.length > 0 && <div className="assistant-review"><h3>Still to resolve</h3><ul>{deferred.map((part,index) => <li key={index}>{part}</li>)}</ul></div>}
        {question && <p className="assistant-question">{question}</p>}
        <label htmlFor="assistant-route-prompt">{question ? 'Your answer' : planChange ? 'Refine this plan' : conversation.current.length ? 'What would you like to change next?' : 'What would you like to plan or change?'}</label>
        <textarea id="assistant-route-prompt" rows={3} maxLength={2000} value={prompt} disabled={busy}
          placeholder={question ? 'Answer the question here.' : planChange ? 'Make it 40 km, keep the café, and prefer less climbing.' : conversation.current.length ? 'Make it shorter, change the colour, or keep refining this route.' : 'Plan a 50 km road ride from Durand Coffee in Hamilton, with a café halfway.'}
          onChange={event => { cancel(); setPrompt(event.target.value); if (!question && !draft) setMessage(''); }} />
        <p className="field-help">{conversation.current.length ? 'Your earlier request is kept. Use New request to start over.' : 'Plan a loop, revise a preview, or edit this route. Places and routes are confirmed before anything is added.'}</p>
        <div className="assistant-actions">
          <button type="button" disabled={busy || !prompt.trim()} onClick={() => void ask()}>{busy ? 'Thinking…' : question || planChange || conversation.current.length ? 'Continue' : 'Review request'}</button>
          {busy && <button type="button" onClick={() => { cancel(); setMessage('Cancelled. Nothing changed.'); }}>Cancel</button>}
          <button type="button" onClick={newRequest}>New request</button>
          <button type="button" disabled={busy} onClick={manualPlan}>Plan using controls</button>
        </div>
      </div>
    </details>
  );
}
