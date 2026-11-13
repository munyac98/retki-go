import {useEffect, useRef, useState} from 'react';
import type {RouteDocument} from '@the-mapper/engine';
import {flattened} from './route-document';
import {geometryKey} from './surfaces';

type Kind = 'water' | 'cafe' | 'shop';
type Amenity = Readonly<{kind: Kind; name?: string; latitude: number; longitude: number; distanceAlongMeters: number; offRouteMeters: number}>;
type Part = Readonly<{state: 'loading'} | {state: 'done'; amenities: readonly Amenity[]} | {state: 'unavailable'}>;
type Search = Readonly<{key: string; places: Part; water: Part}>;

const LABEL: Record<Kind, string> = {water: 'Drinking water', cafe: 'Café', shop: 'Shop'};
const km = (meters: number) => `${(meters / 1000).toFixed(1)} km`;
const REQUEST_TIMEOUT_MS = 30_000;

/** The longest stretch, start to finish, without a water stop. */
export function longestDryStretch(amenities: readonly Amenity[], totalMeters: number): number {
  const water = amenities.filter(a => a.kind === 'water').map(a => a.distanceAlongMeters).sort((a, b) => a - b);
  let previous = 0, longest = 0;
  for (const at of [...water, totalMeters]) { longest = Math.max(longest, at - previous); previous = at; }
  return longest;
}

function routeLength(document: RouteDocument) {
  const points = flattened(document);
  let total = 0;
  for (let index = 1; index < points.length; index++) {
    const a = points[index - 1]!, b = points[index]!;
    const rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLon = (b.lng - a.lng) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
    total += 2 * 6_371_008.8 * Math.asin(Math.sqrt(h));
  }
  return total;
}

const amenitiesOf = (part: Part | undefined) => part?.state === 'done' ? part.amenities : [];

/**
 * Finds water, cafés and shops along the route. Places and water are fetched
 * separately so fast café results show while a slower water lookup finishes.
 * Results are view-only map markers.
 */
export function StopsFinder({route, api, getMap}: Readonly<{route: RouteDocument; api: string; getMap(): any}>) {
  const [search, setSearch] = useState<Search>();
  const [error, setError] = useState('');
  const markers = useRef<any[]>([]);
  const key = route.segments.length ? geometryKey(route) : '';
  const current = search && search.key === key ? search : undefined;
  const loading = current?.places.state === 'loading' || current?.water.state === 'loading';
  const amenities = current
    ? [...amenitiesOf(current.places), ...amenitiesOf(current.water)].sort((a, b) => a.distanceAlongMeters - b.distanceAlongMeters)
    : [];

  // Markers follow the current results and disappear once the route changes.
  useEffect(() => {
    const map = getMap(), Marker = (window as any).mapboxgl?.Marker;
    if (!map || !Marker || !amenities.length) return;
    markers.current = amenities.map(amenity => {
      const element = document.createElement('div');
      element.className = `retki-stop-marker retki-stop-marker--${amenity.kind}`;
      element.title = `${amenity.name || LABEL[amenity.kind]} · ${km(amenity.distanceAlongMeters)}`;
      return new Marker({element}).setLngLat([amenity.longitude, amenity.latitude]).addTo(map);
    });
    return () => { markers.current.forEach(marker => marker.remove()); markers.current = []; };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- markers follow the result parts, not array identity.
  }, [current?.places, current?.water, getMap]);

  async function fetchPart(scope: 'places' | 'water'): Promise<Part> {
    try {
      const response = await fetch(`${api}/amenities?only=${scope}`, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({points: flattened(route)}), signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        // A rejected request (too many searches, invalid route) applies to both parts.
        if (response.status === 429 || response.status === 422) setError(result.error || 'Stops couldn’t be found. Try again.');
        return {state: 'unavailable'};
      }
      if (result.waterUnavailable || result.placesUnavailable) return {state: 'unavailable'};
      return {state: 'done', amenities: result.amenities ?? []};
    } catch {
      return {state: 'unavailable'};
    }
  }

  function find() {
    setError('');
    setSearch({key, places: {state: 'loading'}, water: {state: 'loading'}});
    for (const scope of ['places', 'water'] as const) {
      void fetchPart(scope).then(part => setSearch(previous => previous && previous.key === key ? {...previous, [scope]: part} : previous));
    }
  }

  const total = current ? routeLength(route) : 0;
  const counts = (['water', 'cafe', 'shop'] as const).map(kind => [kind, amenities.filter(a => a.kind === kind).length] as const);
  const countLabel = (kind: Kind, count: number) => kind === 'water' ? `${count} water` : kind === 'cafe' ? `${count} ${count === 1 ? 'café' : 'cafés'}` : `${count} ${count === 1 ? 'shop' : 'shops'}`;
  return (
    <details className="control-group">
      <summary>Water &amp; food{current && !loading && <span className="control-summary-value">{amenities.length} stops</span>}</summary>
      <div className="control-body stops-finder">
        {!current && <p className="control-hint">Find drinking water, cafés and shops along the route.</p>}
        {search && !current && <p className="control-hint">The route changed since the last search.</p>}
        <button type="button" disabled={loading || !route.segments.length} aria-busy={loading} onClick={find}>
          {loading ? 'Searching…' : current ? 'Search again' : 'Find stops along the route'}
        </button>
        {error && <p role="alert">{error}</p>}
        {current && (
          <>
            <p className="stops-finder__summary">
              {counts.map(([kind, count]) => {
                const part = kind === 'water' ? current.water : current.places;
                if (part.state !== 'done') return null;
                return <span key={kind} className={`stops-finder__count stops-finder__count--${kind}`}>{countLabel(kind, count)}</span>;
              })}
            </p>
            {current.places.state === 'loading' && <p className="stops-finder__pending" role="status">Finding cafés and shops…</p>}
            {current.places.state === 'unavailable' && <p className="stops-finder__note" role="status">Cafés and shops couldn’t be checked right now. Search again in a minute.</p>}
            {current.water.state === 'loading' && <p className="stops-finder__pending" role="status">Checking water taps…</p>}
            {current.water.state === 'unavailable' && <p className="stops-finder__note" role="status">Water taps couldn’t be checked right now (OpenStreetMap is busy). Search again in a few minutes.</p>}
            {current.water.state === 'done' && <p className="stops-finder__dry">Longest stretch without water: <strong>{km(longestDryStretch(amenities, total))}</strong></p>}
            {amenities.length > 0 && (
              <ol className="stops-finder__list">
                {amenities.map((amenity, index) => (
                  <li key={`${amenity.kind}:${amenity.latitude},${amenity.longitude}:${index}`}>
                    <button type="button" onClick={() => getMap()?.flyTo({center: [amenity.longitude, amenity.latitude], zoom: Math.max(getMap()?.getZoom?.() ?? 15, 15)})}>
                      <span className="stops-finder__km">{km(amenity.distanceAlongMeters)}</span>
                      <span className={`retki-stop-marker retki-stop-marker--${amenity.kind}`} aria-hidden="true" />
                      <span className="stops-finder__name">{amenity.name || LABEL[amenity.kind]}{amenity.name && <small>{LABEL[amenity.kind]}</small>}</span>
                      {amenity.offRouteMeters > 30 && <span className="stops-finder__off">{amenity.offRouteMeters} m off</span>}
                    </button>
                  </li>
                ))}
              </ol>
            )}
            {!loading && amenities.length === 0 && current.places.state === 'done' && <p className="control-hint">No stops found near this route.</p>}
            <p className="control-hint">Places from Mapbox; water from © OpenStreetMap contributors. Opening hours aren’t checked.</p>
          </>
        )}
      </div>
    </details>
  );
}
