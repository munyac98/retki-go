import { coordinateDistanceMeters, routeAnchorOffset, type RouteDocument } from '@the-mapper/engine';
import type {PlaybackRepeat} from './cursor-playback';
import type { CursorChoice } from './route-cursor';
export type PacePoint = {
    lng: number;
    lat: number;
};
export type PaceRider = {
    id: string;
    name: string;
    speedKph: number;
    avatar: Exclude<CursorChoice, 'custom'>;
};
export type PaceSplit = {
    id: string;
    name: string;
    start: number;
    end: number;
};
export type PacePosition = {
    id: string;
    point: PacePoint;
    distanceM: number;
    finished: boolean;
};
export const defaultPaceRiders: readonly PaceRider[] = [
    { id: 'me', name: 'Me', speedKph: 24, avatar: 'cat' },
    { id: 'friend', name: 'Fast friend', speedKph: 32, avatar: 'dog' },
    { id: 'hitter', name: 'Heavy hitter', speedKph: 40, avatar: 'duck' },
];
export const paceSeconds = (meters: number, speedKph: number) => meters / (speedKph / 3.6);
export function paceTime(seconds: number): string {
    const total = Math.round(Math.abs(seconds)), hours = Math.floor(total / 3600), minutes = Math.floor(total % 3600 / 60), rest = total % 60;
    return hours ? `${hours} h ${minutes} min` : `${minutes}:${String(rest).padStart(2, '0')}`;
}
/** Geometry distance, never point index: dense GPX sections cannot slow a rider. */
export function createPaceTrack(points: readonly PacePoint[]) {
    const distances = [0];
    let total = 0;
    for (let i = 1; i < points.length; i++) {
        total += coordinateDistanceMeters({ longitude: points[i - 1].lng, latitude: points[i - 1].lat }, { longitude: points[i].lng, latitude: points[i].lat });
        distances.push(total);
    }
    function at(meters: number): PacePoint {
        if (points.length < 2)
            return points[0] ?? { lng: 0, lat: 0 };
        const distance = Math.max(0, Math.min(total, meters));
        let lo = 1, hi = points.length - 1;
        while (lo < hi) {
            const mid = (lo + hi) >>> 1;
            if (distances[mid] < distance)
                lo = mid + 1;
            else
                hi = mid;
        }
        const left = lo - 1, span = distances[lo] - distances[left], fraction = span ? (distance - distances[left]) / span : 0;
        const delta = ((points[lo].lng - points[left].lng + 540) % 360) - 180;
        return { lng: ((points[left].lng + delta * fraction + 540) % 360) - 180, lat: points[left].lat + (points[lo].lat - points[left].lat) * fraction };
    }
    return { total, at, bounds(from: number, to: number): [[number, number], [number, number]] {
            const start = at(from), end = at(to);
            const included = [start, ...points.filter((_, index) => distances[index] > from && distances[index] < to), end];
            let west = Infinity, east = -Infinity, south = Infinity, north = -Infinity;
            for (const point of included) {
                const longitude = start.lng + ((point.lng - start.lng + 540) % 360) - 180;
                west = Math.min(west, longitude);
                east = Math.max(east, longitude);
                south = Math.min(south, point.lat);
                north = Math.max(north, point.lat);
            }
            return [[west, south], [east, north]];
        } };
}
export function paceRouteSplits(route: RouteDocument): PaceSplit[] {
    return route.sections.flatMap(section => {
        const start = routeAnchorOffset(route, section.start), end = routeAnchorOffset(route, section.end);
        if (start === undefined || end === undefined || end <= start) return [];
        return [{ id: `section:${section.id}`, name: section.name || 'Route section', start, end }];
    });
}
/** All riders share elapsed ride time. Only the replay clock is accelerated. */
export function createPacePlayback(track: ReturnType<typeof createPaceTrack>, riders: readonly PaceRider[], start: number, end: number, show: (positions: readonly PacePosition[], elapsed: number) => void, onPlaying: (playing: boolean) => void) {
    const from = Math.max(0, start), to = Math.min(track.total, end), distance = to - from;
    const available = distance > 0 && riders.length > 0 && riders.every(rider => Number.isFinite(rider.speedKph) && rider.speedKph >= 5 && rider.speedKph <= 80);
    const duration = available ? Math.max(...riders.map(rider => paceSeconds(distance, rider.speedKph))) : 0;
    let elapsed = 0, rate = 2, playing = false, disposed = false, last: number | undefined, frame = 0;
    let repeat:PlaybackRepeat='once';
    function draw() {
        const positions = riders.map(rider => {
            const meters = Math.min(to, from + rider.speedKph / 3.6 * elapsed);
            return { id: rider.id, point: track.at(meters), distanceM: meters - from, finished: meters >= to };
        });
        show(positions, elapsed);
    }
    function pause() {
        if (!playing) return;
        playing = false;
        cancelAnimationFrame(frame);
        last = undefined;
        onPlaying(false);
    }
    function tick(now: number) {
        if (!playing || disposed)
            return;
        if (last !== undefined)
            elapsed += Math.max(0, now - last) / 1000 * duration / 60 * rate;
        last = now;
        if (elapsed >= duration) {
            if(repeat==='loop')elapsed%=duration;
            else {elapsed=duration;draw();pause();return;}
        }
        draw();
        frame = requestAnimationFrame(tick);
    }
    return {
        available,
        duration,
        setRepeat(value:PlaybackRepeat){repeat=value;},
        play() {
            if (!available || playing || disposed) return;
            if (elapsed >= duration) elapsed = 0;
            playing = true;
            last = undefined;
            onPlaying(true);
            draw();
            frame = requestAnimationFrame(tick);
        },
        pause,
        restart() {
            if (!available || disposed) return;
            elapsed = 0;
            last = undefined;
            draw();
        },
        setRate(value: number) {
            if (Number.isFinite(value) && value >= .5 && value <= 16) rate = value;
        },
        destroy() {
            pause();
            disposed = true;
        },
    };
}
