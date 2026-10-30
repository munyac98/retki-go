import { type RouteDocument, type RouteEditor, type RouteEditorCommand, nearestRouteAnchor } from '@the-mapper/engine';
import type { TripPlan } from './trip-plan';
import type { SurfaceReport } from '../surface-types';
import { fromLegacy, type SavedPoint } from '../route-document';
export type PlannedRide = {
    sourceName?: string;
    stops?: {
        point: SavedPoint;
        label: string;
        kind?: string;
        fraction: number;
        atKm?: number;
    }[];
    surface?: SurfaceReport;
    points: SavedPoint[];
    waypoints: SavedPoint[];
    distanceMeters: number;
    elevationGainMeters: number;
    elevationAvailable: boolean;
    deviationPercent: number;
};
export function plannedRideDocument(plan: PlannedRide, name: string, id: string) {
    if (!Array.isArray(plan.points) || plan.points.length < 3 || plan.points.length > 10000 || !Array.isArray(plan.waypoints) || plan.waypoints.length < 3 || plan.waypoints.length > 50)
        throw new Error('The planner returned an incomplete ride.');
    for (const p of [...plan.points, ...plan.waypoints])
        if (!Number.isFinite(p.lng) || !Number.isFinite(p.lat) || Math.abs(p.lng) > 180 || Math.abs(p.lat) > 90)
            throw new Error('The planner returned an invalid location.');
    const doc = fromLegacy({ Name: name, Geometry: plan.points.map(p => ({ ...p, ...(plan.elevationAvailable ? { elevation: p.elevation ?? 0 } : {}) })), Waypoints: plan.waypoints, ...(plan.surface ? { Annotations: { surface: plan.surface } } : {}) }, id);
    const markers = (plan.stops || []).flatMap(stop => { const anchor = nearestRouteAnchor(doc, { longitude: stop.point.lng, latitude: stop.point.lat }); return anchor ? [{ id: crypto.randomUUID(), anchor, label: stop.label, ...(stop.kind === 'cafe' ? { kind: 'cafe' } : {}) }] : []; });
    return { ...doc, markers };
}
export function addPlannedRide(editor: RouteEditor, base: RouteDocument, plan: PlannedRide, rideType: string, trip?: TripPlan) {
    if (editor.document !== base)
        throw new Error('The route changed. Generate a fresh preview before adding it.');
    const name = `${(plan.distanceMeters / 1000).toFixed(1).replace(/\.0$/, '')} km loop`;
    const doc = plannedRideDocument(plan, name, base.id);
    if (!doc.closed)
        throw new Error('The planned ride does not return to its start.');
    const commands: RouteEditorCommand[] = [];
    if (base.segments.length && !base.variants?.length)
        commands.push({ type: 'variant.add', name: base.name || 'Original route' });
    if (!base.segments.length)
        commands.push({ type: 'route.rename', name });
    commands.push({ type: 'variant.add', name, path: { closed: doc.closed, geometryLocked: false, waypoints: doc.waypoints, segments: doc.segments, sections: [], markers: doc.markers } });
    const group = crypto.randomUUID();
    editor.executeAll(commands, { historyGroup: group });
    editor.execute({ type: 'route.extension.set', pluginId: 'retki.routing', value: { ...(editor.document.extensions?.['retki.routing'] || {}), [editor.document.activeVariantId!]: rideType } }, { historyGroup: group });
    if (trip)
        editor.execute({ type: 'route.extension.set', pluginId: 'retki.planning', value: { ...(editor.document.extensions?.['retki.planning'] || {}), [editor.document.activeVariantId!]: JSON.parse(JSON.stringify({ ...trip, useCurrentStart: true, startQuery: undefined })) } }, { historyGroup: group });
    const surface = doc.extensions?.['retki.surfaces']?.primary;
    if (surface)
        editor.execute({ type: 'route.extension.set', pluginId: 'retki.surfaces', value: { ...(editor.document.extensions?.['retki.surfaces'] || {}), [editor.document.activeVariantId!]: surface } }, { historyGroup: group });
}
