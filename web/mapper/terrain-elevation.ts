import type { RouteDocument } from '@the-mapper/engine';
import { flattened } from './route-document';
/** Recover missing heights without changing coordinates or manufacturing coverage. */
export async function recoverElevation(map: unknown, document: RouteDocument, signal: AbortSignal) {
    const result = await (window as any).RetkiRouteVisuals.enrichElevationFromTerrain(map, flattened(document), { signal });
    if (!result || signal.aborted)
        return null;
    let cursor = 0;
    return document.segments.map(segment => {
        const elevations = result.points.slice(cursor, cursor + segment.geometry.coordinates.length).map((point: any) => point.elevation);
        cursor += segment.geometry.coordinates.length - 1;
        return { ...segment, elevations };
    });
}
