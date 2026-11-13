import { lineDistanceMeters, sliceLine, type Coordinate, type RouteDocument, type RouteSpanFact } from '@the-mapper/engine';
import { isUnpavedSurfaceFact, surfaceCategory } from './surfaces';
import {routeColors, ribbonWidth} from './upstream/packages/map-gl/src/route-colors';
/** Shared overlays for editor and public map; no host draws its own route layers. */
export function surfaceOverlays(route: RouteDocument, facts: readonly RouteSpanFact[]) {
    const baseWidth = route.style.width ?? 5;
    const colors = routeColors(route.style);
    const ribbon = colors && route.style.gradientMode === 'ribbon' && route.style.colorBy !== 'elevation' && route.style.colorBy !== 'grade';
    const width = Math.max(7, (ribbon ? ribbonWidth(colors, baseWidth) : baseWidth) + 2);
    return displayUnpavedSpans(route, facts).flatMap(fact => {
        const geometry = routeSpanGeometry(route, fact);
        const appearance = surfaceAppearance(String(fact.value));
        return geometry ? [{ id: `surface:${fact.id}`, geometry, interactive: false, placement: 'above-route' as const,
                color: appearance.color, decoration: appearance.decoration, decorationColor: appearance.decorationColor, opacity: 1, width }] : [];
    });
}
// Show a trail as a continuous stretch across a short, explicitly paved crossing.
// Missing/unknown evidence and longer road sections remain separate. Source facts
// and surface totals are never changed by this display-only grouping.
const MAX_CROSSING_METERS = 30;
const MIN_TRAIL_METERS = 100;
const TOUCHING_METERS = .01;
type SurfaceSpan = {fact: RouteSpanFact; start: number; end: number; kind: string};
function displayUnpavedSpans(route: RouteDocument, facts: readonly RouteSpanFact[]): RouteSpanFact[] {
    const positions = new Map<string, {start: number; length: number}>();
    let distance = 0;
    for (const segment of route.segments) {
        const length = lineDistanceMeters(segment.geometry);
        positions.set(segment.id, {start: distance, length});
        distance += length;
    }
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
        if (previous && span.start <= previous.end + TOUCHING_METERS) {
            if (span.end > previous.end) stretches[stretches.length - 1] = combine(previous, span);
        } else stretches.push(span);
    }
    const pavedCrossing = (start: number, end: number) => {
        let covered = start;
        for (const span of spans) {
            if (span.end <= start) continue;
            if (span.start >= end) break;
            if (span.kind !== 'paved' || span.start > covered + TOUCHING_METERS) return false;
            covered = Math.max(covered, span.end);
        }
        return covered >= end - TOUCHING_METERS;
    };
    const grouped: SurfaceSpan[] = [];
    for (const span of stretches) {
        const previous = grouped.at(-1);
        if (previous && span.start - previous.end <= MAX_CROSSING_METERS
            && previous.end - previous.start >= MIN_TRAIL_METERS && span.end - span.start >= MIN_TRAIL_METERS
            && pavedCrossing(previous.end, span.start)) {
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
        const appearance = surfaceAppearance(value);
        return {
            id: `surface:${value}`,
            label: surfaceCategory(value).label,
            color: appearance.color,
            decoration: appearance.decoration,
            description: 'Short paved crossings may be joined visually. Surface totals use the original data.',
        };
    });
}
function surfaceAppearance(value: string) {
    return { color: surfaceCategory(value).color, decorationColor: '#fff0c2', decoration: 'dashed' as const };
}
