import type { Map, Marker } from 'mapbox-gl';
import { cursorArtwork } from './route-cursor';
import type { PaceRider, PacePosition } from './pace-comparison';
const colors = ['#285b4d', '#974b24', '#55549a', '#306b8b', '#8a395d', '#6e651e'];
/** Labels use text nodes; a public visitor's name is never treated as markup. */
export function createPaceMarkers(map: Map, riders: readonly PaceRider[], createMarker: (element: HTMLElement, offset: [number, number]) => Marker, reducedMotion: boolean) {
    const markers = riders.map((rider, index) => {
        const element = document.createElement('div');
        element.className = 'pace-map-rider';
        element.style.setProperty('--rider-color', colors[index % colors.length]);
        element.style.setProperty('--rider-label-offset', `${index * 16}px`);
        const label = document.createElement('span');
        label.className = 'pace-map-rider__label';
        label.textContent = `${rider.name} · ${rider.speedKph} km/h`;
        label.title = `${rider.name} · ${rider.speedKph} km/h`;
        const art = document.createElement('span');
        art.className = 'pace-map-rider__art';
        art.innerHTML = cursorArtwork(rider.avatar, !reducedMotion);
        element.append(label, art);
        const marker = createMarker(element, [0, 0]);
        let visible = false, previousX: number | undefined;
        return { id: rider.id, show(position: PacePosition) {
                const x = map.project([position.point.lng, position.point.lat]).x;
                if (previousX !== undefined && Math.abs(x - previousX) > 1)
                    art.style.transform = `scaleX(${x < previousX ? -1 : 1})`;
                previousX = x;
                marker.setLngLat([position.point.lng, position.point.lat]);
                if (!visible) {
                    marker.addTo(map);
                    visible = true;
                }
                element.classList.toggle('is-finished', position.finished);
            }, resize(size: number) {
                element.style.setProperty('--rider-size', `${size}px`);
            }, destroy() { marker.remove(); } };
    });
    return { resize(sizes: Readonly<Record<string, number>>) {
            for (const marker of markers) marker.resize(sizes[marker.id] ?? 24);
        }, show(positions: readonly PacePosition[]) { for (const position of positions)
            markers.find(marker => marker.id === position.id)?.show(position); }, destroy() { markers.forEach(marker => marker.destroy()); } };
}
