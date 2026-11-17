import {placeWaypointData} from './planned-stops';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {coordinate, nearestRouteAnchor, routeDistanceMeters, type RouteDocument, type RouteEditor, type RoutePlanner} from '@the-mapper/engine';
import {flattened} from './route-document';
import {useRoutePlanner} from './upstream/packages/react/src/use-route-planner';
import {STOP_LABEL, StopIcon, stopIconMarkup, type StopKind} from './stop-icons';
import {geometryKey} from './surfaces';
import {keepStopPopupVisible, stopPopupContent, type StopPlace} from './stop-popup';

type Amenity = StopPlace;
type Part = Readonly<{state: 'loading'} | {state: 'done'; amenities: readonly Amenity[]} | {state: 'unavailable'}>;
type Search = Readonly<{key: string; places: Part}>;
type Detour = Readonly<{name: string; beforeMeters: number; waypointId: string; initialState: RoutePlanner["state"]}>;

const km = (meters: number) => `${(meters / 1000).toFixed(1)} km`;
const REQUEST_TIMEOUT_MS = 30_000;
const KINDS = ['cafe', 'food'] as const;
const countLabel = (kind: StopKind, count: number) =>
  kind === 'water' ? `${count} water` : kind === 'cafe' ? `${count} ${count === 1 ? 'café' : 'cafés'}` : `${count} food`;

const amenitiesOf = (part: Part | undefined) => part?.state === 'done' ? part.amenities : [];

/**
 * Finds selected cafés and food along the route and can add one as a detour.
 * Only selected categories are requested. Map markers are view-only.
 */
export function StopsFinder({route, editor, planner, api, getMap, markersVisible = true}: Readonly<{markersVisible?: boolean; route: RouteDocument; editor: RouteEditor; planner: RoutePlanner; api: string; getMap(): any}>) {
  const [search, setSearch] = useState<Search>();
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<readonly ('cafe' | 'food')[]>(['cafe']);
  const [checkingStop, setCheckingStop] = useState(false);
  const stopRequest = useRef<AbortController | undefined>(undefined);
  const [detour, setDetour] = useState<Detour>();
  const [notice, setNotice] = useState<{text: string}>();
  const [place, setPlace] = useState<Amenity>();
  const plannerState = useRoutePlanner(planner);
  const routing = plannerState.status === "routing";
  const adding = checkingStop || !!detour;
  useEffect(() => () => stopRequest.current?.abort(), []);
  const request = useRef<AbortController | undefined>(undefined);
  const key = route.segments.length ? geometryKey(route) : '';
  const current = search && search.key === key ? search : undefined;
  const loading = current?.places.state === 'loading';
  const amenities = useMemo(() => [...amenitiesOf(current?.places)].sort((a, b) => a.distanceAlongMeters - b.distanceAlongMeters), [current?.places]);

  useEffect(() => {
    setError('');
    setSearch(previous => previous?.places.state === 'loading' ? undefined : previous);
    return () => request.current?.abort();
  }, [key, selected]);

  // Keep recognisable place icons at every zoom.
  useEffect(() => {
    const map = getMap(), Marker = (window as any).mapboxgl?.Marker;
    if (!markersVisible || !map || !Marker || !amenities.length) return;
    const markers = amenities.map(amenity => {
      const element = document.createElement('button');
      element.type = 'button';
      element.setAttribute('aria-label', `Show ${amenity.name || STOP_LABEL[amenity.kind]}`);
      element.addEventListener('click', event => {event.stopPropagation(); setPlace(amenity);});
      element.className = `retki-stop-icon retki-stop-icon--${amenity.kind} retki-stop-pin`;
      element.innerHTML = stopIconMarkup(amenity.kind);
      element.title = `${amenity.name || STOP_LABEL[amenity.kind]} · ${km(amenity.distanceAlongMeters)}`;
      return new Marker({element}).setLngLat([amenity.longitude, amenity.latitude]).addTo(map);
    });
    return () => { markers.forEach(marker => marker.remove()); };

  }, [amenities, markersVisible, getMap]);

  const fetchPart = useCallback(async (scope: 'cafe' | 'food', signal: AbortSignal): Promise<readonly Amenity[]> => {
    const response = await fetch(`${api}/amenities?only=${scope}`, {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({points: flattened(route)}),
      signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Stops couldn’t be found. Try again.');
    if (result.placesUnavailable) throw new Error(`${scope === 'cafe' ? 'Cafés' : 'Food places'} couldn’t be checked right now.`);
    if (!Array.isArray(result.amenities)) throw new Error('The stop search returned an incomplete response. Try again.');
    return result.amenities;
  }, [api, route]);

  const find = useCallback(() => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setError('');
    setSearch({key, places: {state: 'loading'}});
    void Promise.allSettled(selected.map(scope => fetchPart(scope, controller.signal))).then(results => {
      if (controller.signal.aborted) return;
      const amenities: Amenity[] = [];
      const errors: string[] = [];
      let succeeded = false;
      for (const result of results) {
        if (result.status === 'fulfilled') {
          succeeded = true;
          amenities.push(...result.value);
        } else {
          errors.push(result.reason instanceof Error ? result.reason.message : String(result.reason));
        }
      }
      setError(errors.join(' '));
      setSearch({key, places: succeeded ? {state: 'done', amenities} : {state: 'unavailable'}});
    });
  }, [fetchPart, key, selected]);

  /** Check both connections before inserting; the planner reuses the routed legs. */
  async function addToRoute(amenity: Amenity) {
    if (stopRequest.current || detour || routing) return;
    const at = coordinate(amenity.longitude, amenity.latitude);
    const before = editor.document;
    const anchor = nearestRouteAnchor(before, at);
    if (!anchor) return;
    const name = amenity.name || STOP_LABEL[amenity.kind];
    setNotice(undefined);
    setError('');
    const controller = new AbortController();
    stopRequest.current = controller;
    setCheckingStop(true);
    const beforeMeters = routeDistanceMeters(before);
    try {
      await planner.prepareWaypointInsertion(anchor.segmentId, at, controller.signal);
      if (controller.signal.aborted) return;
      if (editor.document !== before) throw new Error('The route changed. Add the stop again.');
      const initialState = planner.state;
      const updated = editor.execute({type: 'waypoint.insert', segmentId: anchor.segmentId, coordinate: at, name, data:placeWaypointData(amenity)});
      const waypoint = updated.waypoints.find(point => !before.waypoints.some(previous => previous.id === point.id))!;
      setDetour({name, beforeMeters, waypointId: waypoint.id, initialState});
    } catch (error) {
      if (!controller.signal.aborted) setError(`“${name}” could not be added: ${error instanceof Error ? error.message : String(error)} Your route hasn’t been changed.`);
    } finally {
      if (stopRequest.current === controller) {
        stopRequest.current = undefined;
        setCheckingStop(false);
      }
    }
  }

  useEffect(() => {
    const map = getMap(), Popup = (window as any).mapboxgl?.Popup;
    if (!markersVisible) {setPlace(undefined); return;}
    if (!place || !map || !Popup || !amenities.includes(place)) return;
    const content = stopPopupContent(place, adding || routing, () => {setPlace(undefined); void addToRoute(place);});
    const popup = new Popup({anchor: 'bottom', offset: 18, maxWidth: '300px', className: 'retki-place-popup'}).setLngLat([place.longitude, place.latitude]).setDOMContent(content).addTo(map);
    const stopFitting = keepStopPopupVisible(map, popup, content);
    const close = () => setPlace(previous => previous === place ? undefined : previous);
    popup.on('close', close);
    return () => {stopFitting(); popup.off('close', close); popup.remove();};
  }, [place, amenities, route, detour, adding, routing, markersVisible, getMap]);

  // A settled request is not necessarily successful. Use the planner's actual result.
  useEffect(() => {
    if (!detour) return;
    if (!route.waypoints.some(point => point.id === detour.waypointId)) {
      setDetour(undefined);
      return;
    }
    if (plannerState === detour.initialState || plannerState.status === 'routing') return;
    if (plannerState.status === 'error') {
      setDetour(undefined);
      return;
    }
    if (plannerState.status !== 'success') return;
    const added = routeDistanceMeters(route) - detour.beforeMeters;
    setNotice({text: `Added “${detour.name}” to the route (${added >= 0 ? '+' : '−'}${km(Math.abs(added))}).`});
    setDetour(undefined);
    if (search) find();
  }, [detour, plannerState, route, search, find]);

  return (
    <section className="control-group stops-finder-panel">
      <header className="stops-finder-heading"><h2>Find stops</h2></header>
      <p className="control-hint">Cafés and food within 3 km of the route. Distances off route are measured in a straight line.</p>
      <div className="control-body stops-finder">

        {search && !current && !adding && <p className="control-hint">The route changed since the last search.</p>}
        <fieldset className="stops-finder__choices" disabled={loading || adding}>
          <legend>Search for</legend>
          {KINDS.map(kind => <label key={kind}><input type="checkbox" checked={selected.includes(kind)}
            onChange={event => {setSelected(previous => event.target.checked ? [...previous, kind] : previous.filter(value => value !== kind)); setSearch(undefined);}} />
            {kind === 'cafe' ? 'Cafés & bakeries' : 'Restaurants & food'}</label>)}
        </fieldset>
        <button type="button" disabled={!selected.length || loading || adding || !route.segments.length} aria-busy={loading} onClick={find}>
          {loading ? 'Searching…' : current ? 'Search again' : 'Explore along this route'}
        </button>
        {error && <p className="stops-finder__note" role="alert">{error}</p>}
        {checkingStop && <p className="stops-finder__pending" role="status">Checking the cycling connection…</p>}
        {detour && <p className="stops-finder__pending" role="status">Adding “{detour.name}” to the route…</p>}
        {notice && (
          <p className="stops-finder__added" role="status">
            <span>{notice.text}</span>

          </p>
        )}
        {current && (
          <>
            <p className="stops-finder__summary">
              {KINDS.map(kind => {
                const part = current.places;
                if (part.state !== 'done') return null;
                return <span key={kind} className="stops-finder__count"><StopIcon kind={kind} />{countLabel(kind, amenities.filter(a => a.kind === kind).length)}</span>;
              })}
            </p>
            {current.places.state === 'loading' && <p className="stops-finder__pending" role="status">Finding cafés and food…</p>}
            {amenities.length > 0 && (
              <ol className="stops-finder__list">
                {amenities.map((amenity, index) => (
                  <li key={`${amenity.kind}:${amenity.latitude},${amenity.longitude}:${index}`}>
                    <button type="button" className="stops-finder__place" title="Show on map"
                      onClick={() => {setPlace(amenity); getMap()?.flyTo({center: [amenity.longitude, amenity.latitude], zoom: Math.max(getMap()?.getZoom?.() ?? 15, 15)});}}>
                      <span className="stops-finder__km">{km(amenity.distanceAlongMeters)}</span>
                      <StopIcon kind={amenity.kind} />
                      <span className="stops-finder__name">{amenity.name || STOP_LABEL[amenity.kind]}{amenity.offRouteMeters > 30 && <small>{amenity.offRouteMeters} m off route</small>}</span>
                    </button>
                    <button type="button" className="stops-finder__add" disabled={adding || routing}
                      aria-label={`Add ${amenity.name || STOP_LABEL[amenity.kind]} to the route`} title="Add to route as a stop"
                      onClick={() => {void addToRoute(amenity);}}>Add</button>
                  </li>
                ))}
              </ol>
            )}
            {!loading && amenities.length === 0 && current.places.state === 'done' && <p className="control-hint">No stops found near this route.</p>}
          </>
        )}
      </div>
    </section>
  );
}
