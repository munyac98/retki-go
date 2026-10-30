import { type RouteDocument, coordinateDistanceMeters } from '@the-mapper/engine';
import type { SavedPoint } from '../route-document';
import type { ResolvedPlace } from './assistant-actions';
export type TripStop = {
    query: string;
    fraction: number;
    kind?: 'cafe';
};
export type TripPlan = {
    startQuery?: string;
    useCurrentStart: boolean;
    distanceKm: number;
    rideType: string;
    stops: TripStop[];
    cafe: boolean;
    cafeFraction: number;
    preference: string;
    quietRoads: boolean;
    allowRetracing: boolean;
    useExisting: boolean;
    keepFirstKm: number;
};
export const placeKey = (query: string) => query.trim().toLowerCase().replace(/\s+/g, ' ');
export const defaultTrip = (hasStart: boolean): TripPlan => ({ useCurrentStart: hasStart, startQuery: '', distanceKm: 50, rideType: 'road', stops: [], cafe: false, cafeFraction: .5, preference: 'balanced', quietRoads: false, allowRetracing: false, useExisting: true, keepFirstKm: 0 });
export function tripPlan(values: Record<string, unknown>): TripPlan { const plan = { ...defaultTrip(false), ...values } as TripPlan; if (plan.preference === 'quiet') { plan.preference = 'balanced'; plan.quietRoads = true; } return plan; }
export function validTrip(plan: TripPlan, hasStart: boolean) {
    const automatic = plan.distanceKm === 0 && Array.isArray(plan.stops) && plan.stops.length > 0 && plan.keepFirstKm === 0;
    return Number.isFinite(plan.distanceKm) && (automatic || (plan.distanceKm >= 5 && plan.distanceKm <= 150))
        && (plan.useCurrentStart ? hasStart && !plan.startQuery : typeof plan.startQuery === 'string' && plan.startQuery.trim().length >= 2 && plan.startQuery.length <= 150)
        && ['road', 'gravel', 'mountain_bike'].includes(plan.rideType)
        && ['balanced', 'less_climbing', 'more_climbing'].includes(plan.preference)
        && Number.isFinite(plan.keepFirstKm) && plan.keepFirstKm >= 0 && (automatic || plan.keepFirstKm < plan.distanceKm * .8)
        && Number.isFinite(plan.cafeFraction) && plan.cafeFraction >= .1 && plan.cafeFraction <= .9
        && typeof plan.allowRetracing === 'boolean' && typeof plan.quietRoads === 'boolean' && typeof plan.cafe === 'boolean' && typeof plan.useExisting === 'boolean'
        && Array.isArray(plan.stops) && plan.stops.length + (plan.cafe ? 1 : 0) <= 4
        && plan.stops.every((s, i) => typeof s.query === 'string' && s.query.trim().length >= 2 && s.query.length <= 150
            && (!s.kind || s.kind === 'cafe') && Number.isFinite(s.fraction) && s.fraction >= .05 && s.fraction <= .95
            && (i === 0 || s.fraction >= plan.stops[i - 1].fraction));
}
export function coordinateOf(point: SavedPoint) { return { longitude: point.lng, latitude: point.lat }; }
export function pathLength(points: SavedPoint[]) { return points.slice(1).reduce((sum, p, i) => sum + coordinateDistanceMeters(coordinateOf(points[i]), coordinateOf(p)), 0); }
export function clipPrefix(points: SavedPoint[], km: number) {
    if (!Number.isFinite(km) || km <= 0 || points.length < 2)
        throw new Error('There is no route to preserve yet. Generate a route first.');
    const target = km * 1000, result = [points[0]];
    let length = 0;
    for (let i = 1; i < points.length; i++) {
        const previous = points[i - 1], point = points[i], step = coordinateDistanceMeters(coordinateOf(previous), coordinateOf(point));
        if (length + step >= target && step > 0) {
            const t = (target - length) / step;
            result.push({ lng: ((previous.lng + (((point.lng - previous.lng + 540) % 360) - 180) * t + 540) % 360) - 180, lat: previous.lat + (point.lat - previous.lat) * t, ...(Number.isFinite(previous.elevation) && Number.isFinite(point.elevation) ? { elevation: previous.elevation! + (point.elevation! - previous.elevation!) * t } : {}) });
            return result;
        }
        result.push(point);
        length += step;
    }
    throw new Error('The portion to preserve is longer than the current route.');
}
export function pointAtFraction(points: SavedPoint[], fraction: number) { const result = clipPrefix(points, pathLength(points) * fraction / 1000); return coordinateOf(result.at(-1)!); }
export type ConfirmedPlaces = Map<string, ResolvedPlace>;
export function planningFromDocument(doc: RouteDocument): TripPlan | null {
    const value = doc.extensions?.['retki.planning']?.[doc.activeVariantId || 'primary'];
    if (!value || typeof value !== 'object' || Array.isArray(value))
        return null;
    const intent = tripPlan(value as Record<string, unknown>);
    return validTrip(intent, doc.waypoints.length > 0) ? intent : null;
}
