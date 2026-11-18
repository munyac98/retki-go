import { MapboxRenderer, MAPBOX_STYLES, type MapboxRendererOptions } from '@the-mapper/mapbox';
/** Shared route presentation; hosts only supply behavior and layout padding. */
export function createRouteRenderer(options: MapboxRendererOptions) {
    return new MapboxRenderer({
        decorativePatterns: false,
        style: MAPBOX_STYLES.outdoors,
        ...options,
        waypointStyle: { endpointRadius: 12, viaRadius: 2.5, startColor: '#416c86', finishColor: '#283d48', loopColor: '#416c86', ...options.waypointStyle },
    });
}
