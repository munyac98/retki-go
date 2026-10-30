import '../../../internal/web/assets/assistant.css';
import './styles.css';
import {useEffect, useRef, useState} from 'react';
import type {CameraOptions, FitBoundsOptions, Map} from 'mapbox-gl';
import {Marker} from '../mapbox-global';
import {createRangeHighlight} from '../range-highlight';
import {RouteAssistant} from './RouteAssistant';

// Paused prototype. Keep preview rendering and its save guard together when
// reconnecting this hook in main.tsx; the form assistant is independent.
export function useRouteAssistant(getMap: () => Map | null, padding: () => NonNullable<FitBoundsOptions>['padding']) {
    const layer = useRef<ReturnType<typeof createRangeHighlight> | null>(null);
    const start = useRef<InstanceType<typeof Marker> | null>(null);
    const camera = useRef<CameraOptions | null>(null);
    const [previewVisible, setPreviewVisible] = useState(false);
    useEffect(() => () => { layer.current?.destroy(); start.current?.remove(); }, []);

    function preview(points: {lng: number; lat: number}[] | undefined, restore = true) {
        setPreviewVisible(!!points?.length);
        const map = getMap();
        if (!map) return;
        layer.current ??= createRangeHighlight(map, 'retki-planned-ride');
        if (points?.length) {
            if (!start.current) {
                start.current = new Marker({color: '#4169b5', scale: .65});
                const element = start.current.getElement();
                element.title = 'Start and finish of the proposed ride';
                element.setAttribute('role', 'img');
                element.setAttribute('aria-label', element.title);
                element.addEventListener('click', event => event.stopPropagation());
            }
            start.current.setLngLat([points[0].lng, points[0].lat]).addTo(map);
            camera.current ??= {center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch()};
            layer.current.show(points.map(point => [point.lng, point.lat]), '#4169b5', {padding: padding(), duration: 350});
        } else {
            layer.current.clear();
            start.current?.remove();
            start.current = null;
            if (restore && camera.current) map.jumpTo(camera.current);
            camera.current = null;
        }
    }
    return {panel: <RouteAssistant onPreview={preview}/>, previewVisible};
}
