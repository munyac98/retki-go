import { MapboxRenderer, MAPBOX_STYLES, type MapboxRendererOptions } from '@the-mapper/mapbox';
/** Shared route presentation; hosts only supply behavior and layout padding. */
export function createRouteRenderer(options: MapboxRendererOptions) {
    return new MapboxRenderer({
        decorativePatterns: false,
        style: MAPBOX_STYLES.outdoors,
        ...options,
        waypointStyle: { endpointRadius: 8, viaRadius: 2.5, startColor: '#285b4d', finishColor: '#285b4d', loopColor: '#285b4d', ...options.waypointStyle },
    });
}
