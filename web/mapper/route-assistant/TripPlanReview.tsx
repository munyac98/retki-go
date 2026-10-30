import { useEffect, useRef, useState } from 'react';
import {coordinateDistanceMeters} from '@the-mapper/engine';
import { editor, root, flattened, getEditRevision } from '../host';
import { AssistantPlacePicker } from './AssistantPlacePicker';
import type { ResolvedPlace } from './assistant-actions';
import { addPlannedRide, type PlannedRide } from './ride-plan';
import { clipPrefix, coordinateOf, validTrip, placeKey, pointAtFraction, type TripPlan, type ConfirmedPlaces } from './trip-plan';
type Preview = {
    revision: number;
    routes: PlannedRide[];
};
type Props = {
    disabled?: boolean;
    intent: TripPlan;
    places: ConfirmedPlaces;
    previousPoints?: PlannedRide['points'];
    onPreview(points: PlannedRide['points'] | undefined, restore?: boolean): void;
    onIntent(intent: TripPlan): void;
    onCandidate(candidate: PlannedRide): void;
    onApplied(): void;
};
function includesCafe(route: PlannedRide | undefined, cafe: ResolvedPlace | undefined) {
    return !!cafe && !!route?.stops?.some(stop => stop.kind === 'cafe'
        && stop.label === cafe.label && coordinateDistanceMeters(coordinateOf(stop.point), cafe) <= 10);
}
export function TripPlanReview(props: Props) {
    const [intent, setIntent] = useState(props.intent);
    const [resolved, setResolved] = useState<Record<string, ResolvedPlace>>(() => Object.fromEntries([props.intent.startQuery, ...props.intent.stops.map(s => s.query)].filter((q): q is string => !!q).flatMap(q => { const place = props.places.get(placeKey(q)); return place && (!props.intent.stops.some(s => placeKey(s.query) === placeKey(q) && s.kind === 'cafe') || place.category === 'cafe') ? [[placeKey(q), place]] : []; })));
    const [cafe, setCafe] = useState<ResolvedPlace>();
    const [preview, setPreview] = useState<Preview | null>(null), [selected, setSelected] = useState(0);
    const [busy, setBusy] = useState(false), [error, setError] = useState(''), [status, setStatus] = useState('');
    const pending = useRef<AbortController | null>(null), heading = useRef(Math.floor(Math.random() * 360));
    const callbacks = useRef(props);
    callbacks.current = props;
    useEffect(() => () => { pending.current?.abort(); callbacks.current.onPreview(undefined); }, []);
    useEffect(() => {
        if (props.disabled && pending.current) {
            cancel();
            setStatus('Routing cancelled. Your route is unchanged.');
        }
    }, [props.disabled]);
    const current = preview?.routes[selected];
    const start = intent.useCurrentStart ? editor.document.waypoints[0]?.coordinate : resolved[placeKey(intent.startQuery || '')];
    const missing = !start || intent.stops.some(stop => !resolved[placeKey(stop.query)]);
    const cafeIncluded = includesCafe(current, cafe);
    const needsCafe = intent.cafe && !cafeIncluded;
    function cancel() { pending.current?.abort(); pending.current = null; setBusy(false); }
    function invalidate() { cancel(); setPreview(null); props.onPreview(undefined); setError(''); setStatus(''); }
    function update(patch: Partial<TripPlan>) { invalidate(); const next = { ...intent, ...patch }; setIntent(next); props.onIntent(next); }
    function choose(query: string, place: ResolvedPlace | undefined) { invalidate(); setResolved(before => { const next = { ...before }; if (place) {
        next[placeKey(query)] = place;
        next[placeKey(place.label.slice(0, 150))] = place;
        props.places.set(placeKey(query), place);
        props.places.set(placeKey(place.label), place);
        if (props.places.size > 16)
            props.places.delete(props.places.keys().next().value!);
    }
    else {
        delete next[placeKey(query)];
        props.places.delete(placeKey(query));
    } ; return next; }); }
    function chooseStop(index: number, place: ResolvedPlace | undefined) {
        const query = place?.label.slice(0, 150) || intent.stops[index].query;
        if (place) {
            const next = { ...intent, stops: intent.stops.map((stop, i) => i === index ? { ...stop, query } : stop) };
            setIntent(next); props.onIntent(next);
        }
        choose(query, place);
    }
    function chooseStart(place:ResolvedPlace|undefined){
        const query=place?.label.slice(0,150)||intent.startQuery||'';
        let cleared=false;
        if(place){
            const previous=props.previousPoints?.[0];
            cleared=intent.keepFirstKm>0&&!!previous&&coordinateDistanceMeters(coordinateOf(previous),place)>300;
            const next={...intent,startQuery:query,keepFirstKm:cleared?0:intent.keepFirstKm};
            setIntent(next);props.onIntent(next);
        }
        choose(query,place);
        if(cleared)setStatus('The starting place changed, so the old fixed beginning was cleared.');
    }
    async function generate(includeCafe = false) {
        if (!start || missing)
            return;
        if (!validTrip(intent, editor.document.waypoints.length > 0)) {
            setError(intent.keepFirstKm >= intent.distanceKm * .8
                ? 'Choose a longer distance or stop keeping the original beginning. Leave at least 20% of the ride for a new return.'
                : 'Use up to four stops, including any additional café.');
            return;
        }
        cancel();
        const request = new AbortController();
        pending.current = request;
        setBusy(true);
        setError('');
        setStatus(includeCafe ? 'Routing through your café…' : 'Finding routes that match your plan…');
        const base = editor.document;
        const revision = getEditRevision();
        try {
            const stops = intent.stops.map(stop => ({ point: { lng: resolved[placeKey(stop.query)].longitude, lat: resolved[placeKey(stop.query)].latitude }, label: resolved[placeKey(stop.query)].label, kind: stop.kind || resolved[placeKey(stop.query)].category || '', fraction: stop.fraction }));
            if (intent.cafe && cafe)
                stops.push({ point: { lng: cafe.longitude, lat: cafe.latitude }, label: cafe.label, kind: 'cafe', fraction: intent.cafeFraction });
            stops.sort((a, b) => a.fraction - b.fraction);
            const prefix = intent.keepFirstKm > 0 ? clipPrefix(props.previousPoints || flattened(base), intent.keepFirstKm) : undefined;
            const response = await fetch(root.dataset.planUrl!, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: request.signal, body: JSON.stringify({ start: { lng: start.longitude, lat: start.latitude }, distanceKm: intent.distanceKm, rideType: intent.rideType, preference: intent.preference, quietRoads: intent.quietRoads, allowRetracing: intent.allowRetracing, useExisting: intent.useExisting, heading: heading.current, stops, ...(prefix ? { prefix } : {}), ...(includeCafe && current ? { base: current.points } : {}) }) });
            const body = await response.json();
            if (request.signal.aborted || pending.current !== request)
                return;
            if (!response.ok)
                throw new Error(body.error || 'Couldn’t plan this ride.');
            if (getEditRevision() !== revision)
                throw new Error('Your route changed. Generate a fresh preview.');
            if (!Array.isArray(body.routes) || !body.routes.length)
                throw new Error('No routes matched these requirements.');
            if (includeCafe && current?.surface)
                for (const route of body.routes) {
                    if (!route.surface && route.points.length === current.points.length && route.points.every((point: {
                        lng: number;
                        lat: number;
                    }, i: number) => point.lng === current.points[i].lng && point.lat === current.points[i].lat))
                        route.surface = current.surface;
                }
            setPreview({ revision, routes: body.routes });
            setSelected(0);
            props.onPreview(body.routes[0].points);
            props.onCandidate(body.routes[0]);
            heading.current = (heading.current + 137) % 360;
            setStatus(intent.cafe && !cafe ? 'Choose a café near the requested part of this route, then include it.' : 'Preview ready. Your existing route is unchanged.');
            if (intent.cafe && cafe) {
                const next = { ...intent, cafe: false, stops: [...intent.stops, { query: cafe.label.slice(0, 150), kind: 'cafe' as const, fraction: intent.cafeFraction }].sort((a, b) => a.fraction - b.fraction) };
                props.places.set(placeKey(cafe.label.slice(0, 150)), cafe);
                props.onIntent(next);
            }
        }
        catch (cause) {
            if (!request.signal.aborted) {
                setError(cause instanceof Error ? cause.message : 'Couldn’t plan this ride.');
                setStatus(preview ? 'Your previous preview is unchanged.' : '');
            }
        }
        finally {
            if (pending.current === request) {
                pending.current = null;
                setBusy(false);
            }
        }
    }
    function accept() { if (!preview || needsCafe)
        return; try {
        const draft = preview;
        if (getEditRevision() !== draft.revision)
            throw new Error('The route changed. Generate a fresh preview.');
        cancel();
        setPreview(null);
        props.onPreview(undefined, false);
        addPlannedRide(editor, editor.document, draft.routes[selected], intent.rideType, { ...intent, cafe: false, stops: [...intent.stops, ...(intent.cafe && cafe ? [{ query: cafe.label.slice(0, 150), fraction: intent.cafeFraction, kind: 'cafe' as const }] : [])].sort((a, b) => a.fraction - b.fraction) });
        props.onApplied();
    }
    catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Couldn’t add this route.');
    } }
    const cafeBias = current ? pointAtFraction(current.points, intent.cafeFraction) : undefined;
    return <fieldset className="trip-review" aria-label="Ride plan" disabled={props.disabled}>
  <div className="assistant-summary"><h3>{intent.distanceKm === 0 ? 'Loop through your stops' : `${intent.distanceKm} km loop`} · {intent.rideType === 'road' ? 'Road' : intent.rideType === 'gravel' ? 'Mixed surfaces' : 'Mountain bike'}</h3><p>Start and finish: {intent.useCurrentStart ? 'Current route’s start' : intent.startQuery || 'Choose a place'}</p>{intent.stops.map((stop, index) => <p key={index}>{intent.distanceKm === 0 ? `Stop ${index + 1}` : `${Math.round(stop.fraction * 100)}% into ride`} · {stop.query}</p>)}{intent.cafe && <p>Café stop · around {Math.round(intent.cafeFraction * 100)}% into the ride</p>}{intent.keepFirstKm > 0 && <p>Keep the first {intent.keepFirstKm.toFixed(1).replace(/\.0$/, '')} km unchanged</p>}<p>{intent.preference === 'less_climbing' ? 'Prefer less climbing' : intent.preference === 'more_climbing' ? 'Prefer more climbing' : 'Balanced climbing'}{intent.quietRoads ? ' · Prefer quieter roads' : ''}{intent.allowRetracing ? ' · Out-and-back allowed' : ''} · {intent.useExisting ? 'Include eligible saved routes' : 'Generate new routes'}</p></div>
  {!intent.useCurrentStart && <AssistantPlacePicker title="Confirm the start" change={{ type: 'route.startAt', values: { query: intent.startQuery || '' } }} document={editor.document} selected={resolved[placeKey(intent.startQuery || '')]} onSelect={chooseStart}/>}
  {intent.stops.map((stop, index) => <div className="trip-stop-review" key={stop.query + index}><button className="trip-stop-remove" type="button" aria-label={`Remove ${stop.query} from plan`} title="Remove stop" onClick={()=>update({stops:intent.stops.filter((_,i)=>i!==index),...(intent.stops.length === 1 && intent.distanceKm === 0 ? {distanceKm:50} : {})})}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"/></svg></button><AssistantPlacePicker title={`Confirm stop ${index + 1}`} category={stop.kind === 'cafe' ? 'cafe' : undefined} named={stop.kind === 'cafe'} change={{ type: 'route.via', values: { query: stop.query } }} document={editor.document} bias={start} selected={resolved[placeKey(stop.query)]} onSelect={place => chooseStop(index, place)}/></div>)}
  <details className="assistant-preview-details"><summary>Adjust requirements</summary><div className="trip-review__settings">
   {editor.document.waypoints.length > 0 && <label><input type="checkbox" checked={intent.useCurrentStart} onChange={e => update({ useCurrentStart: e.target.checked, startQuery: '',keepFirstKm:0 })}/>Use current route’s start</label>}
   {intent.keepFirstKm > 0 && <button type="button" onClick={() => update({keepFirstKm:0})}>Allow changes to the whole route</button>}
   <label><input type="checkbox" checked={intent.distanceKm === 0} disabled={!intent.stops.length || intent.keepFirstKm > 0} onChange={e => update({ distanceKm: e.target.checked ? 0 : Math.max(5, Math.min(150, Math.round(current ? current.distanceMeters / 1000 : 50))) })}/>Let the stops determine distance</label>
   {intent.distanceKm > 0 && <label>Approximate distance · {intent.distanceKm} km<input type="range" aria-label="Target distance" min={5} max={150} step={1} value={intent.distanceKm} onChange={e => update({ distanceKm: Number(e.target.value) })}/></label>}
   <label>Riding preference<select value={intent.rideType} onChange={e => update({ rideType: e.target.value })}><option value="road">Road</option><option value="gravel">Mixed surfaces</option><option value="mountain_bike">Mountain bike</option></select></label>
   <label>Climbing preference<select value={intent.preference} onChange={e => update({ preference: e.target.value })}><option value="balanced">Balanced</option><option value="less_climbing">Less climbing</option><option value="more_climbing">More climbing</option></select></label>
   <label><input type="checkbox" checked={intent.allowRetracing} onChange={e => update({ allowRetracing: e.target.checked })}/>Allow an out-and-back on the same roads</label>
   <label><input type="checkbox" checked={intent.quietRoads} onChange={e => update({ quietRoads: e.target.checked })}/>Prefer quieter roads</label>
   <label><input type="checkbox" disabled={!intent.cafe && intent.stops.length >= 4} checked={intent.cafe} onChange={e => update({ cafe: e.target.checked })}/>{intent.stops.some(s=>s.kind==='cafe')?'Find an additional café':'Find a café stop'}</label>
   <label><input type="checkbox" checked={intent.useExisting} onChange={e => update({ useExisting: e.target.checked })}/>Include eligible saved routes</label>
  </div></details>
  {error && <p role="alert">{error}</p>}{status && <p role="status">{status}</p>}
  {preview && <div className="ride-planner__choices" role="group" aria-label="Suggested routes">{preview.routes.map((route, index) => <button type="button" key={index} aria-pressed={selected === index} onClick={() => { setSelected(index); if (!includesCafe(route, cafe))
        setCafe(undefined); props.onPreview(route.points); props.onCandidate(route); }}><span>{(route.distanceMeters / 1000).toFixed(1)} km · {route.elevationAvailable ? `${route.elevationGainMeters} m climbing` : 'Elevation unavailable'}</span><small>{route.sourceName ? `Based on ${route.sourceName}` : 'New route'}{intent.distanceKm > 0 ? ` · ${route.deviationPercent > 0 ? '+' : ''}${route.deviationPercent}% from target` : ' · Through your selected stops'}</small>{route.stops?.map((stop, i) => <small key={i}>{stop.label} · {stop.atKm?.toFixed(1)} km</small>)}</button>)}</div>}
  {current && intent.cafe && <div className="trip-cafe"><AssistantPlacePicker key={selected} title={`Cafés near ${Math.round(intent.cafeFraction * 100)}% into this route`} category="cafe" bias={cafeBias} change={{ type: 'route.via', values: { query: '' } }} document={editor.document} selected={cafe} onSelect={place => { cancel(); setCafe(place); setError(''); }}/>{cafe && !cafeIncluded && <button type="button" disabled={busy} onClick={() => void generate(true)}>Include café and update route</button>}<p className="field-help">Opening hours aren’t verified. A café is included only after the route is recalculated.</p></div>}
  <div className="assistant-actions"><button type="button" disabled={busy || missing} onClick={() => void generate()}>{busy ? 'Finding routes…' : preview ? 'Generate again' : 'Find routes'}</button>{current && <button type="button" disabled={busy || needsCafe} onClick={accept}>Use this route</button>}{busy && <button type="button" onClick={() => { cancel(); setStatus('Cancelled. Your route is unchanged.'); }}>Cancel routing</button>}</div>
  {missing && <p className="field-help">Select matching places above before finding routes.</p>}
  {intent.distanceKm === 0 && <p className="field-help">Distance will be calculated from your selected stops. Trips up to 150 km are supported.</p>}
  <p className="field-help">Climbing depends on the roads nearby; a completely flat route or exact elevation total isn’t guaranteed. Distance and surface coverage are estimates. Review the preview, then use Save route to keep it.</p>
 </fieldset>;
}
