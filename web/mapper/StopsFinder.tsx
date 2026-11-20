import {mountStopClusters} from './stop-clusters';
import {placeWaypointData} from './planned-stops';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {coordinate, nearestRouteAnchor, routeDistanceMeters, type RouteDocument, type RouteEditor, type RoutePlanner} from '@the-mapper/engine';
import {flattened} from './route-document';
import {useRoutePlanner} from './upstream/packages/react/src/use-route-planner';
import {STOP_LABEL, StopIcon} from './stop-icons';
import {geometryKey} from './surfaces';
import {keepStopPopupVisible, stopPopupContent, type StopPlace} from './stop-popup';

type Amenity = StopPlace;
type Search = Readonly<{key: string; amenities: readonly Amenity[]}>;

const km = (meters: number) => `${(meters / 1000).toFixed(1)} km`;
const REQUEST_TIMEOUT_MS = 30_000;
const searchText = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
const KINDS = ['cafe', 'food'] as const;
const countLabel = (kind: (typeof KINDS)[number], count: number) =>
  kind === 'cafe' ? `${count} ${count === 1 ? 'café' : 'cafés'}` : `${count} food`;

/**
 * Finds selected cafés and food along the route and can add one as a detour.
 * Only selected categories are requested. Map markers are view-only.
 */
export function StopsFinder({route, editor, planner, api, getMap, markersVisible = true}: Readonly<{markersVisible?: boolean; route: RouteDocument; editor: RouteEditor; planner: RoutePlanner; api: string; getMap(): any}>) {
  const [search, setSearch] = useState<Search>();
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState<readonly ('cafe' | 'food')[]>(['cafe']);
  const [adding, setAdding] = useState(false);
  const stopRequest = useRef<AbortController | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{text: string}>();
  const [place, setPlace] = useState<Amenity>();
  const plannerState = useRoutePlanner(planner);
  const routing = plannerState.status === "routing";
  useEffect(() => () => stopRequest.current?.abort(), []);
  const request = useRef<AbortController | undefined>(undefined);
  const key = route.segments.length ? geometryKey(route) : '';
  const stale = !!search && search.key !== key;
  const amenities = useMemo(() => [...(search?.amenities ?? [])].sort((a, b) => a.distanceAlongMeters - b.distanceAlongMeters), [search]);
  const visibleAmenities = useMemo(() => {
    const query = searchText(filter);
    if (!query) return amenities;
    return amenities.filter(place => searchText(`${place.name ?? ''} ${place.address ?? ''}`).includes(query));
  }, [amenities, filter]);

  useEffect(() => {
    setError('');
    setLoading(false);
    return () => request.current?.abort();
  }, [key, selected]);

  useEffect(() => {
    const map = getMap(), Marker = (window as any).mapboxgl?.Marker;
    if (!markersVisible || !map || !Marker || !visibleAmenities.length) return;
    return mountStopClusters(map, visibleAmenities, element => new Marker({element}), setPlace, setError);
  }, [visibleAmenities, markersVisible, getMap]);

  const fetchPart = useCallback(async (scope: 'cafe' | 'food', signal: AbortSignal): Promise<readonly Amenity[]> => {
    const response = await fetch(`${api}/amenities?only=${scope}`, {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({points: flattened(route)}),
      signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
    });
    let result;
    try {
      result = await response.json();
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      if (response.status === 504) throw new Error('Café and food search timed out. Try again in a minute.');
      if (!response.ok) throw new Error(`Café and food search is temporarily unavailable (HTTP ${response.status}). Try again in a minute.`);
      throw new Error('The stop search returned an invalid response. Try again.');
    }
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
    setLoading(true);
    void Promise.allSettled(selected.map(scope => fetchPart(scope, controller.signal))).then(results => {
      if (controller.signal.aborted) return;
      const amenities: Amenity[] = [];
      const errors = new Set<string>();
      let succeeded = false;
      for (const result of results) {
        if (result.status === 'fulfilled') {
          succeeded = true;
          amenities.push(...result.value);
        } else {
          errors.add(result.reason instanceof Error ? result.reason.message : String(result.reason));
        }
      }
      setError(Array.from(errors).join(' '));
      if (succeeded) setSearch({key, amenities});
      setLoading(false);
    });
  }, [fetchPart, key, selected]);

  /** Check both connections before inserting; the planner reuses the routed legs. */
  async function addToRoute(amenity: Amenity) {
    if (stopRequest.current || routing) return;
    const at = coordinate(amenity.longitude, amenity.latitude);
    const before = editor.document;
    const anchor = nearestRouteAnchor(before, at);
    if (!anchor) return;
    const name = amenity.name || STOP_LABEL[amenity.kind];
    setNotice(undefined);
    setError('');
    const controller = new AbortController();
    stopRequest.current = controller;
    setAdding(true);
    const beforeMeters = routeDistanceMeters(before);
    try {
      const updated = await planner.insertWaypoint({type: 'waypoint.insert', segmentId: anchor.segmentId, coordinate: at, name, data:placeWaypointData(amenity)}, controller.signal);
      if (controller.signal.aborted) return;
      const added = routeDistanceMeters(updated) - beforeMeters;
      setNotice({text: `Added “${name}” to the route (${added >= 0 ? '+' : '−'}${km(Math.abs(added))}).`});
    } catch (error) {
      if (!controller.signal.aborted) setError(`“${name}” could not be added: ${error instanceof Error ? error.message : String(error)} Your route hasn’t been changed.`);
    } finally {
      if (stopRequest.current === controller) {
        stopRequest.current = undefined;
        setAdding(false);
      }
    }
  }

  useEffect(() => {
    const map = getMap(), Popup = (window as any).mapboxgl?.Popup;
    if (!markersVisible) {setPlace(undefined); return;}
    if (!place || !map || !Popup || !visibleAmenities.includes(place)) return;
    const content = stopPopupContent(place, adding || routing, () => {setPlace(undefined); void addToRoute(place);});
    const popup = new Popup({anchor: 'bottom', offset: 18, maxWidth: '300px', className: 'retki-place-popup'}).setLngLat([place.longitude, place.latitude]).setDOMContent(content).addTo(map);
    const stopFitting = keepStopPopupVisible(map, popup, content);
    const close = () => setPlace(previous => previous === place ? undefined : previous);
    popup.on('close', close);
    return () => {stopFitting(); popup.off('close', close); popup.remove();};
  }, [place, visibleAmenities, route, adding, routing, markersVisible, getMap]);

  return (
    <section className="control-group stops-finder-panel">
      <header className="stops-finder-heading"><h2>Cafés &amp; food</h2></header>
      <p className="control-hint">Search within 3 km of your route. Roads may make the ride to a stop longer than the distance shown.</p>
      <div className="control-body stops-finder">

        {stale && <p className="control-hint">The route changed. These distances are from your last search; search again to update them.</p>}
        <fieldset className="stops-finder__choices" disabled={loading || adding}>
          <legend>Search for</legend>
          {KINDS.map(kind => <label key={kind}><input type="checkbox" checked={selected.includes(kind)}
            onChange={event => {setSelected(previous => event.target.checked ? [...previous, kind] : previous.filter(value => value !== kind)); setSearch(undefined);}} />
            {kind === 'cafe' ? 'Cafés & bakeries' : 'Restaurants & food'}</label>)}
        </fieldset>
        <button type="button" disabled={!selected.length || loading || adding || !route.segments.length} aria-busy={loading} onClick={find}>
          {loading ? 'Searching…' : search ? 'Search again' : 'Find cafés & food'}
        </button>
        {error && <p className="stops-finder__note" role="alert">{error}</p>}
        {adding && <p className="stops-finder__pending" role="status">Checking the cycling connection…</p>}
        {notice && (
          <p className="stops-finder__added" role="status">
            <span>{notice.text}</span>
          </p>
        )}
        {loading && <p className="stops-finder__pending" role="status">Finding cafés and food…</p>}
        {search && (
          <>
            <p className="stops-finder__summary">
              {KINDS.map(kind => {
                return <span key={kind} className="stops-finder__count"><StopIcon kind={kind} />{countLabel(kind, visibleAmenities.filter(a => a.kind === kind).length)}</span>;
              })}
            </p>
            {(amenities.length > 10 || filter.length > 0) && <label className="stops-finder__filter">
              <span>Filter places <small aria-hidden="true">{visibleAmenities.length} / {amenities.length}</small></span>
              <input type="search" value={filter} placeholder="Name or address" onChange={event => {setFilter(event.target.value); setPlace(undefined);}} />
            </label>}
            {visibleAmenities.length > 0 && (
              <ol className="stops-finder__list">
                {visibleAmenities.map((amenity, index) => (
                  <li key={`${amenity.kind}:${amenity.latitude},${amenity.longitude}:${index}`}>
                    <button type="button" className="stops-finder__place" title="Show on map"
                      onClick={() => {setPlace(amenity); getMap()?.flyTo({center: [amenity.longitude, amenity.latitude], zoom: Math.max(getMap()?.getZoom?.() ?? 18, 18)});}}>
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
            {!loading && amenities.length > 0 && visibleAmenities.length === 0 && <p className="control-hint" role="status">No places match this filter.</p>}
            {!loading && amenities.length === 0 && <p className="control-hint">No stops found near this route.</p>}
          </>
        )}
      </div>
    </section>
  );
}
