import type {GeoJSONSource, Map as MapboxMap, Marker} from 'mapbox-gl';
import type {FeatureCollection, Point} from 'geojson';
import {STOP_LABEL, stopIconMarkup} from './stop-icons';
import type {StopPlace} from './stop-popup';

const sourceID = 'retki-search-places';
const layerID = 'retki-search-places-loader';

/** Mapbox clusters the data in its worker; DOM pins retain icons and keyboard access. */
export function mountStopClusters(
  map: MapboxMap,
  places: readonly StopPlace[],
  createMarker: (element: HTMLElement) => Marker,
  onPlace: (place: StopPlace) => void,
  onError: (message: string) => void,
) {
  let disposed = false;
  const pins = new Map<string, Marker>();
  const data: FeatureCollection<Point, {index: number}> = {
    type: 'FeatureCollection',
    features: places.map((place, index) => ({
      type: 'Feature',
      geometry: {type: 'Point', coordinates: [place.longitude, place.latitude]},
      properties: {index},
    })),
  };

  function sync() {
    if (disposed || !map.getSource(sourceID) || !map.isSourceLoaded(sourceID)) return;
    const visible = new Set<string>();
    const bounds = map.getBounds();
    for (const feature of map.querySourceFeatures(sourceID)) {
      if (feature.geometry.type !== 'Point') continue;
      const coordinate = feature.geometry.coordinates as [number, number];
      if (bounds && !bounds.contains(coordinate)) continue;
      const clustered = feature.properties!.cluster === true;
      const id = clustered ? `cluster:${feature.properties!.cluster_id}` : `place:${feature.properties!.index}`;
      if (visible.has(id)) continue; // Adjacent source tiles can contain the same feature.
      visible.add(id);
      const existing = pins.get(id);
      if (existing) {
        existing.setLngLat(coordinate);
        continue;
      }
      const element = document.createElement('button');
      element.type = 'button';
      if (clustered) {
        const count = Number(feature.properties!.point_count);
        element.className = 'retki-stop-cluster';
        element.textContent = String(count);
        element.setAttribute('aria-label', `Zoom in to see ${count} places`);
        element.title = `${count} nearby places. Click to zoom in.`;
        element.addEventListener('click', event => {
          event.stopPropagation();
          const source = map.getSource(sourceID) as GeoJSONSource | undefined;
          if (!source) return;
          source.getClusterExpansionZoom(Number(feature.properties!.cluster_id), (error, zoom) => {
            if (disposed || map.getSource(sourceID) !== source) return;
            if (error) {
              onError(`These places couldn't be expanded. Zoom in to see them. ${error.message}`);
              return;
            }
            map.easeTo({center: coordinate, zoom: zoom!, duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 350});
          });
        });
      } else {
        const place = places[Number(feature.properties!.index)];
        element.className = `retki-stop-icon retki-stop-icon--${place.kind} retki-stop-pin`;
        element.innerHTML = stopIconMarkup(place.kind);
        element.setAttribute('aria-label', `Show ${place.name || STOP_LABEL[place.kind]}`);
        element.title = `${place.name || STOP_LABEL[place.kind]} · ${(place.distanceAlongMeters / 1000).toFixed(1)} km`;
        element.addEventListener('click', event => {event.stopPropagation(); onPlace(place);});
      }
      pins.set(id, createMarker(element).setLngLat(coordinate).addTo(map));
    }
    for (const [id, pin] of pins) {
      if (!visible.has(id)) {pin.remove(); pins.delete(id);}
    }
  }

  function install() {
    if (disposed) return;
    pins.forEach(pin => pin.remove());
    pins.clear();
    if (!map.getSource(sourceID)) {
      map.addSource(sourceID, {type: 'geojson', data, cluster: true, clusterRadius: 48, clusterMaxZoom: 17});
    }
    // A referenced source is loaded by Mapbox. All visible artwork is in the DOM pins.
    if (!map.getLayer(layerID)) {
      map.addLayer({id: layerID, type: 'circle', source: sourceID, paint: {'circle-radius': 1, 'circle-opacity': 0}});
    }
    sync();
  }
  const sourceChanged = (event: {sourceId?: string}) => {if (event.sourceId === sourceID) sync();};
  // Other sources can still be loading when markers are toggled back on.
  // That does not emit another style.load; idle lets us install once they finish.
  const whenReady = () => {if (!map.getSource(sourceID) && map.isStyleLoaded()) install();};
  map.on('idle', whenReady);
  map.on('style.load', install);
  map.on('sourcedata', sourceChanged);
  map.on('moveend', sync);
  if (map.isStyleLoaded()) install();

  return () => {
    disposed = true;
    map.off('idle', whenReady);
    map.off('style.load', install);
    map.off('sourcedata', sourceChanged);
    map.off('moveend', sync);
    pins.forEach(pin => pin.remove());
    pins.clear();
    if (map.getLayer(layerID)) map.removeLayer(layerID);
    if (map.getSource(sourceID)) map.removeSource(sourceID);
  };
}
