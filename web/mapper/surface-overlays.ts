import { sliceLine, type Coordinate, type RouteDocument, type RouteSpanFact } from '@the-mapper/engine';
import { isUnpavedSurfaceFact, surfaceLabel } from './surfaces';
/** Shared overlays for editor and public map; no host draws its own route layers. */
export function surfaceOverlays(route: RouteDocument, facts: readonly RouteSpanFact[]) {
    return facts.filter(isUnpavedSurfaceFact).flatMap(fact => {
        const geometry = routeSpanGeometry(route, fact);
        const appearance = surfaceAppearance(String(fact.value));
        return geometry ? [{ id: `surface:${fact.id}`, geometry, interactive: false, placement: 'above-route' as const,
                color: appearance.color, decoration: appearance.decoration, decorationColor: appearance.decorationColor, opacity: 1, width: 3 }] : [];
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
    return [...new Set(facts.filter(isUnpavedSurfaceFact).map(({ value }) => String(value)))].map((value) => {
        const appearance = surfaceAppearance(value);
        return {
            id: `surface:${value}`,
            label: `${surfaceLabel(value)} surface`,
            color: appearance.color,
            decoration: appearance.decoration,
        };
    });
}
export function surfaceStatusText(facts: readonly RouteSpanFact[]) {
    const unpaved = facts.filter(isUnpavedSurfaceFact).length;
    return unpaved === 0
        ? facts.some(fact=>fact.value === "unknown") ? "Surfaces checked · some coverage unknown" : "Surfaces checked · no mapped unpaved spans"
        : `Surfaces checked · ${unpaved} unpaved ${unpaved === 1 ? "span" : "spans"}`;
}
function surfaceAppearance(value: string) {
    const dotted = "dotted" as const;
    switch (value) {
        case "paved_smooth": return { color: "#0d9488", decorationColor: "#134e4a" };
        case "paved": return { color: "#2563eb", decorationColor: "#1e3a8a" };
        case "paved_rough": return { color: "#7c3aed", decorationColor: "#3b0764" };
        case "gravel": return { color: "#f59e0b", decorationColor: "#451a03", decoration: dotted };
        case "compacted": return { color: "#eab308", decorationColor: "#422006", decoration: dotted };
        case "dirt": return { color: "#b45309", decorationColor: "#fffbeb", decoration: dotted };
        case "path": return { color: "#a855f7", decorationColor: "#faf5ff", decoration: dotted };
        case "impassable": return { color: "#dc2626", decorationColor: "#fff7ed", decoration: dotted };
        default: return { color: "#64748b", decorationColor: "#0f172a", decoration: "dashed" as const };
    }
}
