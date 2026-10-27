import type {RawElevationPoint,NormalizedPoint,LngLat} from './types';

export function normalizePoint(point:RawElevationPoint):NormalizedPoint {
	if (!('lng' in point)) {
		return { lng: Number(point[0]), lat: Number(point[1]), elevation: point[2] == null ? null : Number(point[2]) };
	}
	return { lng: Number(point.lng), lat: Number(point.lat), elevation: point.elevation == null ? null : Number(point.elevation) };
}

export function hasElevation(rawPoints:readonly RawElevationPoint[]):boolean {
	return rawPoints.length >= 2 && rawPoints.map(normalizePoint).every((point) => Number.isFinite(point.elevation));
}

export function distanceMeters(left:LngLat,right:LngLat):number {
	const radians = Math.PI / 180;
	const latitude = (right.lat - left.lat) * radians;
	const longitude = (right.lng - left.lng) * radians;
	const a = Math.sin(latitude / 2) ** 2 +
		Math.cos(left.lat * radians) * Math.cos(right.lat * radians) * Math.sin(longitude / 2) ** 2;
	return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
const routeDistanceIndexes = new WeakMap<object,{points:NormalizedPoint[];distances:number[]}>();
export function nearestRouteDistance(rawPoints:readonly RawElevationPoint[],target:LngLat):number {
	let index = routeDistanceIndexes.get(rawPoints);
	if (!index) {
		const points = rawPoints.map(normalizePoint);
		const distances = [0];
		for (let i = 1; i < points.length; i++) distances.push(distances[i - 1] + distanceMeters(points[i - 1], points[i]));
		index = { points, distances }; routeDistanceIndexes.set(rawPoints, index);
	}
	const { points, distances } = index;
	if (points.length < 2) return 0;
	let bestDistance = Infinity;
	let bestRouteM = 0;
	const longitudeScale = Math.cos(target.lat * Math.PI / 180);
	const longitudeDelta = (value:number) => ((value + 540) % 360) - 180;
	for (let index = 1; index < points.length; index++) {
		const start = points[index - 1];
		const end = points[index];
		const dx = longitudeDelta(end.lng - start.lng) * longitudeScale;
		const dy = end.lat - start.lat;
		const denominator = dx * dx + dy * dy;
		const ratio = denominator === 0 ? 0 : Math.max(0, Math.min(1,
			(longitudeDelta(target.lng - start.lng) * longitudeScale * dx + (target.lat - start.lat) * dy) / denominator));
		const offsetX = longitudeDelta(target.lng - start.lng) * longitudeScale - dx * ratio;
		const offsetY = target.lat - start.lat - dy * ratio;
		const distance = offsetX * offsetX + offsetY * offsetY;
		if (distance < bestDistance) {
			bestDistance = distance;
			bestRouteM = distances[index - 1] + (distances[index] - distances[index - 1]) * ratio;
		}
	}
	return Math.round(bestRouteM);
}
