import type { RouteDocument } from '@the-mapper/engine';
import {enrichElevationFromTerrain} from './visuals/terrain-sampling';
import type {TerrainMap} from './visuals/types';
import { flattened } from './route-document';
/** Recover missing heights without changing coordinates or manufacturing coverage. */
export async function recoverElevation(map: TerrainMap, document: RouteDocument, signal: AbortSignal) {
    const result = await enrichElevationFromTerrain(map, flattened(document), { signal });
    if (!result || signal.aborted)
        return null;
    let cursor = 0;
    return document.segments.map(segment => {
        const elevations = result.points.slice(cursor, cursor + segment.geometry.coordinates.length).map((point) => point.elevation);
        cursor += segment.geometry.coordinates.length - 1;
        return { ...segment, elevations };
    });
}
