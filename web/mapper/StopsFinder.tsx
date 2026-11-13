import {useEffect, useRef, useState} from 'react';
import type {RouteDocument} from '@the-mapper/engine';
import {flattened} from './route-document';
import {geometryKey} from './surfaces';

type Kind = 'water' | 'cafe' | 'shop';
type Amenity = Readonly<{kind: Kind; name?: string; latitude: number; longitude: number; distanceAlongMeters: number; offRouteMeters: number}>;
type Search = Readonly<{key: string; amenities: readonly Amenity[]}>;

const LABEL: Record<Kind, string> = {water: 'Drinking water', cafe: 'Café', shop: 'Shop'};
const km = (meters: number) => `${(meters / 1000).toFixed(1)} km`;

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

/** Finds water, cafés and shops along the route; results are view-only map markers. */
export function StopsFinder({route, api, getMap}: Readonly<{route: RouteDocument; api: string; getMap(): any}>) {
  const [search, setSearch] = useState<Search>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const markers = useRef<any[]>([]);
  const key = route.segments.length ? geometryKey(route) : '';
  const current = search && search.key === key ? search : undefined;

  // Markers follow the current results and disappear once the route changes.
  useEffect(() => {
    const map = getMap(), Marker = (window as any).mapboxgl?.Marker;
    if (!map || !Marker || !current) return;
    markers.current = current.amenities.map(amenity => {
      const element = document.createElement('div');
      element.className = `retki-stop-marker retki-stop-marker--${amenity.kind}`;
      element.title = `${amenity.name || LABEL[amenity.kind]} · ${km(amenity.distanceAlongMeters)}`;
      return new Marker({element}).setLngLat([amenity.longitude, amenity.latitude]).addTo(map);
    });
    return () => { markers.current.forEach(marker => marker.remove()); markers.current = []; };
  }, [current, getMap]);

  async function find() {
    setLoading(true); setError('');
    try {
      const response = await fetch(`${api}/amenities`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({points: flattened(route)})});
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Stops couldn’t be found. Try again.');
      setSearch({key, amenities: result.amenities ?? []});
    } catch (e) {
      setError((e as Error).message);
    } finally { setLoading(false); }
  }

  const total = current ? routeLength(route) : 0;
  const counts = current ? (['water', 'cafe', 'shop'] as const).map(kind => [kind, current.amenities.filter(a => a.kind === kind).length] as const) : [];
  return (
    <details className="control-group">
      <summary>Water &amp; food{current && <span className="control-summary-value">{current.amenities.length} stops</span>}</summary>
      <div className="control-body stops-finder">
        {!current && <p className="control-hint">Find drinking water, cafés and shops within 150 m of the route, from OpenStreetMap.</p>}
        {search && !current && <p className="control-hint">The route changed since the last search.</p>}
        <button type="button" disabled={loading || !route.segments.length} aria-busy={loading} onClick={() => void find()}>
          {loading ? 'Searching…' : current ? 'Search again' : 'Find stops along the route'}
        </button>
        {error && <p role="alert">{error}</p>}
        {current && (
          <>
            <p className="stops-finder__summary">
              {counts.map(([kind, count]) => <span key={kind} className={`stops-finder__count stops-finder__count--${kind}`}>{count} {kind === 'water' ? 'water' : kind === 'cafe' ? (count === 1 ? 'café' : 'cafés') : (count === 1 ? 'shop' : 'shops')}</span>)}
            </p>
            <p className="stops-finder__dry">Longest stretch without water: <strong>{km(longestDryStretch(current.amenities, total))}</strong></p>
            {current.amenities.length > 0 && (
              <ol className="stops-finder__list">
                {current.amenities.map((amenity, index) => (
                  <li key={index}>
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
            <p className="control-hint">Map data © OpenStreetMap contributors. Opening hours aren’t checked.</p>
          </>
        )}
      </div>
    </details>
  );
}
