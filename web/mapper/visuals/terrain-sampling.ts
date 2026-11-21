import {normalizePoint,hasElevation,distanceMeters} from './geometry';
import type {RawElevationPoint,ElevationPoint,TerrainMap,TerrainElevation} from './types';

export async function enrichElevationFromTerrain(map:TerrainMap,rawPoints:readonly RawElevationPoint[],options:{signal?:AbortSignal}={}):Promise<TerrainElevation|null> {
	const points = rawPoints.map(normalizePoint);
	if (points.length < 2 || points.some((point) => !Number.isFinite(point.lng) || !Number.isFinite(point.lat))) return null;
	if (hasElevation(rawPoints)) return { points:points as ElevationPoint[], elevationGain:elevationGain(points as ElevationPoint[]) };
	const signal = options.signal;
	const stride = Math.max(1, Math.ceil((points.length - 1) / 511));
	const samples:number[] = [];
	for (let index = 0; index < points.length; index += stride) samples.push(index);
	if (samples.at(-1) !== points.length - 1) samples.push(points.length - 1);
	const distances = [0];
	for (let index = 1; index < points.length; index++) distances.push(distances[index - 1] + distanceMeters(points[index - 1], points[index]));
	const deadline = Date.now() + 8000;
	let samplingTerrain = false;
	try {
		do {
			if (signal?.aborted) return null;
			try {
				if (!map.getSource("retki-terrain-dem")) map.addSource("retki-terrain-dem", {
					type: "raster-dem", url: "mapbox://mapbox.mapbox-terrain-dem-v1", tileSize: 512, maxzoom: 14,
				});
				// Elevation queries need an active DEM, but not visible 3D relief.
				// Respect explicit 3D terrain; otherwise sample on a flat temporary mesh.
				if (!map.getTerrain()) {
					map.setTerrain({ source: "retki-terrain-dem", exaggeration: 0 });
					samplingTerrain = true;
				}
				// Map idle can lag behind terrain tile availability. Query loaded terrain
				// on a bounded timer; null coverage must never become a flat profile.
				const measured = samples.map((index) => ({ index, elevation: map.queryTerrainElevation([points[index].lng, points[index].lat], { exaggerated: false }) }));
				if (measured.every((sample) => Number.isFinite(sample.elevation))) {
					const enriched=points.map(point=>({...point,elevation:point.elevation??NaN}));
					for (let sampleIndex = 1; sampleIndex < measured.length; sampleIndex++) {
						const left = measured[sampleIndex - 1], right = measured[sampleIndex];
						const span = distances[right.index] - distances[left.index];
						for (let index = left.index; index <= right.index; index++) {
							if (Number.isFinite(enriched[index].elevation)) continue;
							const ratio = span > 0 ? (distances[index] - distances[left.index]) / span : 0;
							enriched[index].elevation = left.elevation! + (right.elevation! - left.elevation!) * ratio;
						}
					}
					return { points: enriched, elevationGain: elevationGain(enriched) };
				}
			} catch { /* Styles can be replaced while terrain is loading. */ }
			if (signal?.aborted) return null;
			await new Promise<void>((resolve) => {
				const done = () => { window.clearTimeout(timer); signal?.removeEventListener("abort", done); resolve(); };
				const timer = window.setTimeout(done, 250);
				signal?.addEventListener("abort", done, { once: true });
			});
		} while (Date.now() < deadline);
		return null;
	} finally {
		const terrain = map.getTerrain();
		// Do not undo a user's 3D selection made while tiles were loading.
		if (samplingTerrain && terrain?.source === 'retki-terrain-dem' && terrain.exaggeration === 0) map.setTerrain(null);
	}
}

function elevationGain(points:readonly ElevationPoint[]):number {
	let gain = 0;
	let baseline = points[0]?.elevation || 0;
	for (let index = 1; index < points.length; index++) {
		const difference = points[index].elevation - baseline;
		if (difference >= 1) {
			gain += difference;
			baseline = points[index].elevation;
		} else if (difference <= -1) {
			baseline = points[index].elevation;
		}
	}
	return Math.round(gain);
}
