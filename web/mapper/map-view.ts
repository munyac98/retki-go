// A new route opens where the rider last looked at the map, or at their location
// when they have already allowed it, instead of a fixed city.
const VIEW_KEY = 'retki.map-view';

export type MapView = Readonly<{ center: { longitude: number; latitude: number }; zoom: number }>;
type ViewMap = Pick<import('mapbox-gl').Map, 'getCenter' | 'getZoom' | 'on' | 'off' | 'jumpTo'>;

export function storedMapView(): MapView | undefined {
 try {
  const value = JSON.parse(localStorage.getItem(VIEW_KEY) || 'null');
  const { longitude, latitude } = value?.center ?? {};
  if (Number.isFinite(longitude) && Number.isFinite(latitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 && Number.isFinite(value.zoom)) {
   return { center: { longitude, latitude }, zoom: Math.min(16, Math.max(3, value.zoom)) };
  }
 } catch { /* Private browsing or corrupt storage falls back to the default view. */ }
 return undefined;
}

/** Remembers the view after each move; returns a function that stops listening. */
export function rememberMapView(map: ViewMap): () => void {
 const save = () => {
  const { lng, lat } = map.getCenter();
  try { localStorage.setItem(VIEW_KEY, JSON.stringify({ center: { longitude: lng, latitude: lat }, zoom: map.getZoom() })); } catch { /* Storage is optional. */ }
 };
 map.on('moveend', save);
 return () => map.off('moveend', save);
}

/**
 * First visit only: if location access was granted earlier, centre on it without
 * prompting. Never asks for permission and never moves a map the rider has touched.
 */
export async function startAtGrantedLocation(map: ViewMap, stillUntouched: () => boolean): Promise<void> {
 if (storedMapView() || !navigator.permissions || !navigator.geolocation) return;
 try {
  if ((await navigator.permissions.query({ name: 'geolocation' })).state !== 'granted') return;
 } catch { return; }
 navigator.geolocation.getCurrentPosition(({ coords }) => {
  if (stillUntouched()) map.jumpTo({ center: [coords.longitude, coords.latitude], zoom: 12 });
 }, () => {}, { maximumAge: 10 * 60_000, timeout: 8000 });
}
