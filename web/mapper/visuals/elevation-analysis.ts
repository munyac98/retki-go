import {normalizePoint,distanceMeters} from './geometry';
import type {RawElevationPoint,ElevationPoint,ElevationAnalysis,ElevationReading,ElevationRange,ElevationSlope} from './types';

// Distance-based windows avoid displaying noisy point-to-point gradients.
// One analysis per geometry array; pointer inspection then uses binary search.
const elevationAnalyses = new WeakMap<object,ElevationAnalysis>();
export function analyzeElevation(rawPoints:readonly RawElevationPoint[]):ElevationAnalysis|null {
	if (elevationAnalyses.has(rawPoints)) return elevationAnalyses.get(rawPoints)!;
	const normalized = rawPoints.map(normalizePoint);
	if(normalized.length<2||!normalized.every((point):point is ElevationPoint=>Number.isFinite(point.lng)&&Number.isFinite(point.lat)&&typeof point.elevation==='number'&&Number.isFinite(point.elevation)))return null;
 const points=normalized;
	let total = 0, ascent = 0, descent = 0;
	const samples = points.map((point, index) => {
		if (index) {
			total += distanceMeters(points[index - 1], point);
			const change = point.elevation - points[index - 1].elevation;
			ascent += Math.max(change, 0); descent += Math.max(-change, 0);
		}
		return { distance: total, elevation: point.elevation, ascent, descent };
	});
	if (total < 1) return null;
	const indexAt = (distance:number) => {
		let low = 0, high = samples.length - 1;
		while (low < high) { const middle = (low + high) >>> 1; if (samples[middle].distance < distance) low = middle + 1; else high = middle; }
		return low;
	};
	const at = (distance:number):ElevationReading => {
		const target = Math.max(0, Math.min(total, distance));
		const right = indexAt(target), left = Math.max(0, right - 1);
		const span = samples[right].distance - samples[left].distance;
		const ratio = span > 0 ? (target - samples[left].distance) / span : 0;
		const mix = (key:'elevation'|'ascent'|'descent') => samples[left][key] + (samples[right][key] - samples[left][key]) * ratio;
		return { distance: target, elevation: mix('elevation'), ascent: mix('ascent'), descent: mix('descent'), index: right,
			point: { lng: points[left].lng + (points[right].lng - points[left].lng) * ratio, lat: points[left].lat + (points[right].lat - points[left].lat) * ratio } };
	};
	const range = (start:number,end:number):ElevationRange|null => {
		if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || start < 0 || end > total + .5) return null;
		const a = at(start), b = at(end), distance = b.distance - a.distance;
		if (distance < 1) return null;
		return { startM: a.distance, endM: b.distance, distanceM: distance, ascentM: Math.max(0, b.ascent - a.ascent), descentM: Math.max(0, b.descent - a.descent), netM: b.elevation - a.elevation, grade: (b.elevation - a.elevation) / distance * 100 };
	};
	const gradeAt = (distance:number) => {
		const start = Math.max(0, distance - 100), end = Math.min(total, distance + 100);
		return end - start >= 50 ? (at(end).elevation - at(start).elevation) / (end - start) * 100 : null;
	};
	// Distance-based sampling keeps short climbs visible regardless of point density.
	// Replace isolated >8 m spikes with a three-sample median, preserving ordinary summits.
	const step = Math.max(25, total / 6000), filteredSamples = new Map<number,ElevationReading>();
	const filteredAt = (distance:number):ElevationReading => {
		if (filteredSamples.has(distance)) return filteredSamples.get(distance)!;
		const sample = at(distance);
		const heights = [at(distance - step).elevation, sample.elevation, at(distance + step).elevation].sort((a, b) => a - b);
		const filtered = { ...sample, elevation: Math.abs(sample.elevation - heights[1]) > 8 ? heights[1] : sample.elevation };
		filteredSamples.set(distance, filtered); return filtered;
	};
	// Steepest sustained 100 m window, using the same spike filter as detection.
	// Calculate once per detected slope, never during pointer inspection.
	const steepestGrade = (stats:ElevationRange,direction:number) => {
		const windowM = 100, last = stats.endM - windowM;
		let steepest = -Infinity;
		const inspect = (start:number) => {
			const grade = (filteredAt(start + windowM).elevation - filteredAt(start).elevation) / windowM * 100;
			if (grade * direction > steepest) steepest = grade * direction;
		};
		for (let start = stats.startM; start < last; start += step) inspect(start);
		inspect(last);
		return { maxGrade: steepest * direction, maxGradeWindowM: windowM };
	};
	const detectSlopes = (direction:number, minimumGrade:number, minimumDistance:number, minimumRise:number) => {
	const ranges:ElevationSlope[] = [];
	const climbSample = (distance:number) => {
		const sample = filteredAt(distance);
		return { ...sample, elevation: sample.elevation * direction };
	};
	let valley = climbSample(0), peak = valley, rising = false;
	const finishClimb = () => {
		if (!rising) return;
		let stats = range(valley.distance, peak.distance);
		// Short steep edges can surround a gentler approach or summit. Search the
		// whole ascent for its longest qualifying core, rather than stopping the
		// trim at the first steep 200 m window. Prefix minima keep this linear.
		if (stats && stats.grade * direction < minimumGrade - 1e-6) {
			const core:ElevationReading[] = [], minima:number[] = [];
			for (let d = valley.distance; d < peak.distance; d += step) core.push(at(d));
			core.push(at(peak.distance));
			const adjusted = core.map(s => s.elevation * direction - (minimumGrade / 100) * (s.distance - valley.distance));
			for (let i = 0; i < core.length; i++) if (!minima.length || adjusted[i] < adjusted[minima.at(-1)!]) minima.push(i);
			stats = null;
			for (let end = core.length - 1; end >= 0; end--) {
				while (minima.length && adjusted[end] >= adjusted[minima.at(-1)!] - 1e-8) {
					const start = minima.pop()!, distance = core[end].distance - core[start].distance;
					if (distance >= minimumDistance - 1e-6 && (!stats || distance > stats.distanceM)) stats = range(core[start].distance, core[end].distance);
				}
			}
		}
		// Use the actual valley when a flat bottom straddles the candidate's
		// sampled start. A short look-behind keeps shared hills' boundaries stable.
		if (stats) {
			let base = climbSample(stats.startM);
			for (let index = indexAt(Math.max(0, stats.startM - 100)); index < samples.length && samples[index].distance <= stats.endM - minimumDistance; index++) {
				const sample = climbSample(samples[index].distance);
				if (sample.elevation < base.elevation - .1 || (Math.abs(sample.elevation - base.elevation) <= .1 && sample.distance < base.distance)) base = sample;
			}
			const anchored = range(base.distance, stats.endM);
			if (anchored && anchored.grade * direction >= minimumGrade - 1e-6) stats = anchored;
		}
		if (stats && stats.distanceM >= minimumDistance - 1e-6 && stats.grade * direction >= minimumGrade - 1e-6 && climbSample(stats.endM).elevation - climbSample(stats.startM).elevation >= minimumRise - 1e-6) ranges.push({ ...stats, ...steepestGrade(stats, direction), gainM: Math.max(0, stats.netM), lossM: Math.max(0, -stats.netM) });
	};
	// Anchor samples to individual geometry edges, not distance from the route
	// start. A different approach to the same hill must not change its detection.
	for (let index = 1; index < samples.length; index++) {
	 const previous = samples[index - 1].distance, span = samples[index].distance - previous;
	 const divisions = Math.max(1, Math.ceil(span / step));
	 for (let part = 1; part <= divisions; part++) {
		const sample = climbSample(previous + span * part / divisions);
		const rise = sample.elevation - valley.elevation;
		if (!rising && rise >= 3) rising = true;
		// Retain the local valley through a gentle lead-in. The qualifying-core
		// search removes long flat approaches without moving the base uphill.
		if (sample.elevation < valley.elevation - .1) {
			finishClimb(); valley = sample; peak = sample; rising = false;
		} else if (sample.elevation > peak.elevation + .1) peak = sample;
		// Keep short rests and minor dips within one climb, but separate real descents.
		else if (peak.elevation - sample.elevation >= Math.max(8, Math.min(15, (peak.elevation - valley.elevation) * .15)) || sample.distance - peak.distance >= 500) {
			finishClimb(); valley = sample; peak = sample; rising = false;
		}
	 }
	}
	finishClimb();
	return ranges;
	};
	// Short local climbs still count; keep the 5% average-grade requirement.
	const climbs = detectSlopes(1, 5, 500, 15), descents = detectSlopes(-1, 6, 1000, 15);
	// Short steep drops are warnings, independent of surface tags and long descents.
	const steepDrops = detectSlopes(-1, 12, 500, 60).filter(slope =>
		slope.distanceM > 500 + 1e-6 && slope.grade < -12 - 1e-6);
	const result = { points, samples, total, ascent, descent, at, range, gradeAt, climbs, descents, steepDrops, sampleStepM: step };
	elevationAnalyses.set(rawPoints, result);
	return result;
}
