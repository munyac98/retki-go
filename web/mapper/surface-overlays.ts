import { sliceLine, type Coordinate, type RouteDocument, type RouteSpanFact } from '@the-mapper/engine';
import { isUnpavedSurfaceFact, surfaceCategory } from './surfaces';
import {routeColors, ribbonWidth} from './upstream/packages/map-gl/src/route-colors';
/** Shared overlays for editor and public map; no host draws its own route layers. */
export function surfaceOverlays(route: RouteDocument, facts: readonly RouteSpanFact[]) {
    const baseWidth = route.style.width ?? 5;
    const colors = routeColors(route.style);
    const ribbon = colors && route.style.gradientMode === 'ribbon' && route.style.colorBy !== 'elevation' && route.style.colorBy !== 'grade';
    const width = Math.max(7, (ribbon ? ribbonWidth(colors, baseWidth) : baseWidth) + 2);
    return facts.filter(isUnpavedSurfaceFact).flatMap(fact => {
        const geometry = routeSpanGeometry(route, fact);
        const appearance = surfaceAppearance(String(fact.value));
        return geometry ? [{ id: `surface:${fact.id}`, geometry, interactive: false, placement: 'above-route' as const,
                color: appearance.color, decoration: appearance.decoration, decorationColor: appearance.decorationColor, opacity: 1, width }] : [];
    });
}
function routeSpanGeometry(route: RouteDocument, fact: RouteSpanFact) {
    const startIndex = route.segments.findIndex(({ id }) => id === fact.start.segmentId);
    const endIndex = route.segments.findIndex(({ id }) => id === fact.end.segmentId);
    if (startIndex === -1 || endIndex < startIndex)
        return undefined;
    const coordinates: Coordinate[] = [];
    for (let index = startIndex; index <= endIndex; index += 1) {
        const segment = route.segments[index];
        if (!segment)
            continue;
        const geometry = sliceLine(segment.geometry, index === startIndex ? fact.start.offset : 0, index === endIndex ? fact.end.offset : 1);
        for (const coordinate of geometry.coordinates) {
            const previous = coordinates.at(-1);
            if (previous?.latitude !== coordinate.latitude
                || previous.longitude !== coordinate.longitude)
                coordinates.push(coordinate);
        }
    }
    return coordinates.length < 2 ? undefined : { type: "LineString" as const, coordinates };
}
export function surfaceLegendEntries(facts: readonly RouteSpanFact[]) {
    return [...new Set(facts.filter(isUnpavedSurfaceFact).map(({ value }) => surfaceCategory(String(value)).key))].map((value) => {
        const appearance = surfaceAppearance(value);
        return {
            id: `surface:${value}`,
            label: surfaceCategory(value).label,
            color: appearance.color,
            decoration: appearance.decoration,
        };
    });
}
function surfaceAppearance(value: string) {
    return { color: surfaceCategory(value).color, decorationColor: '#fff0c2', decoration: 'dashed' as const };
}
