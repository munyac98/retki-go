import { coordinateDistanceMeters, lineDistanceMeters, sliceLine, type Coordinate, type RouteDocument, type RouteSpanFact } from '@the-mapper/engine';
import { isUnpavedSurfaceFact, surfaceCategory } from './surfaces';
/** Shared overlays for editor and public map; no host draws its own route layers. */
export function surfaceOverlays(route: RouteDocument, facts: readonly RouteSpanFact[]) {
    const baseWidth = route.style.width ?? 5;
    // Use a full route stroke so surface remains legible at overview zooms.
    const width = Math.max(5, baseWidth);
    return displayUnpavedSpans(route, facts).flatMap(fact => {
        const geometry = routeSpanGeometry(route, fact);
        const appearance = surfaceAppearance();
        return geometry ? [{ id: `surface:${fact.id}`, geometry, interactive: false, placement: 'above-route' as const,
                color: appearance.color, decoration: appearance.decoration, decorationColor: appearance.decorationColor, opacity: 1, width }] : [];
    });
}
// Display-only grouping: bridge tiny tagging gaps and short known road crossings.
// Longer unknown/paved sections remain visible; source facts and totals stay exact.
const MAX_TAGGING_GAP_METERS = 200;
const MAX_CROSSING_METERS = 50;
const MIN_TRAIL_METERS = 30;
const TOUCHING_METERS = .01;
type SurfaceSpan = {fact: RouteSpanFact; start: number; end: number; kind: string};
function displayUnpavedSpans(route: RouteDocument, facts: readonly RouteSpanFact[]): RouteSpanFact[] {
    const positions = new Map<string, {start: number; length: number}>();
    let distance = 0;
    let previousEnd: Coordinate | undefined;
    const breaks: number[] = [];
    for (const segment of route.segments) {
        const start = segment.geometry.coordinates[0];
        if (previousEnd && start && coordinateDistanceMeters(previousEnd, start) > 1) breaks.push(distance);
        previousEnd = segment.geometry.coordinates.at(-1);
        const length = lineDistanceMeters(segment.geometry);
        positions.set(segment.id, {start: distance, length});
        distance += length;
    }
    const continuous = (start: number, end: number) => !breaks.some(at => at >= start - TOUCHING_METERS && at <= end + TOUCHING_METERS);
    const spans: SurfaceSpan[] = [];
    for (const fact of facts) {
        const start = positions.get(fact.start.segmentId), end = positions.get(fact.end.segmentId);
        if (!start || !end) continue;
        spans.push({fact, start: start.start + start.length * fact.start.offset,
            end: end.start + end.length * fact.end.offset,
            kind: isUnpavedSurfaceFact(fact) ? 'unpaved' : surfaceCategory(String(fact.value)).key});
    }
    spans.sort((a, b) => a.start - b.start || a.end - b.end);
    const combine = (left: SurfaceSpan, right: SurfaceSpan): SurfaceSpan => ({...left,
        end: right.end, fact: {...left.fact, end: right.fact.end}});
    const stretches: SurfaceSpan[] = [];
    for (const span of spans) {
        if (span.kind !== 'unpaved') continue;
        const previous = stretches.at(-1);
        if (previous && span.start <= previous.end + TOUCHING_METERS && continuous(previous.end, span.start)) {
            if (span.end > previous.end) stretches[stretches.length - 1] = combine(previous, span);
        } else stretches.push(span);
    }
    const containsPavement = (start: number, end: number) => spans.some(span =>
        span.kind === 'paved' && span.start < end - TOUCHING_METERS && span.end > start + TOUCHING_METERS);
    const grouped: SurfaceSpan[] = [];
    for (const span of stretches) {
        const previous = grouped.at(-1);
        const gap = previous ? span.start - previous.end : Infinity;
        const trailLength = previous ? Math.min(previous.end - previous.start, span.end - span.start) : 0;
        const mappedRoad = previous && containsPavement(previous.end, span.start);
        const maximumGap = mappedRoad ? MAX_CROSSING_METERS : MAX_TAGGING_GAP_METERS;
        // A gap must be shorter than both flanking trails; isolated tiny patches
        // cannot grow across long missing stretches or swallow a mapped road.
        if (previous && trailLength >= MIN_TRAIL_METERS && gap <= Math.min(maximumGap, trailLength)
            && continuous(previous.end, span.start)) {
            grouped[grouped.length - 1] = combine(previous, span);
        } else grouped.push(span);
    }
    return grouped.map(span => span.fact);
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
        const appearance = surfaceAppearance();
        return {
            id: `surface:${value}`,
            label: surfaceCategory(value).label,
            color: appearance.color,
            decoration: appearance.decoration,
            description: 'Known unpaved surfaces. The route color does not imply pavement; missing surface tags remain unknown. Short gaps may be joined visually without changing surface totals.',
        };
    });
}
function surfaceAppearance() {
    return { color: '#9a6700', decorationColor: '#fff6df', decoration: 'dotted' as const };
}
