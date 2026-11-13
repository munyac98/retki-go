import type { MapGlDirectionIcon, MapGlLinePattern } from './map-gl-renderer';
import { ROUTE_ARROW_IMAGE_PREFIX, LINE_PATTERN_IMAGE_PREFIX } from './layer-ids';
import { pointToSegmentDistance } from './renderer-math';
export function builtInDirectionIcons(): readonly MapGlDirectionIcon[] {
    return [
        directionIcon("chevron", [[17, 16], [22, 16], [30, 24], [22, 32], [17, 32], [25, 24]]),
        // Default: a thicker chevron that stays legible with a dark halo on any route colour.
        directionIcon("bold", [[13, 12], [22, 12], [34, 24], [22, 36], [13, 36], [25, 24]]),
        directionIcon("arrow", [[14, 22], [24, 22], [24, 17], [32, 24], [24, 31], [24, 26], [14, 26]]),
        directionIcon("triangle", [[18, 17], [28, 24], [18, 31]]),
    ];
}
export function builtInLinePatterns(phase = 0): readonly MapGlLinePattern[] {
    return [
        { id: "dots", image: mountainsJerseyPatternImage(24, 5, phase), pixelRatio: 2 },
        { id: "confetti", image: dotPatternImage(12, 1.75, phase), pixelRatio: 2 },
        { id: "stripes", image: stripePatternImage(16, phase), pixelRatio: 2 },
    ];
}
function mountainsJerseyPatternImage(size: number, radius: number, phase: number) {
    const data = new Uint8Array(size * size * 4);
    const center = size / 2;
    for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
            const offset = (y * size + x) * 4;
            const shiftedX = (x + phase * size) % size;
            const isDot = Math.hypot(shiftedX - center, y - center) <= radius;
            data[offset] = isDot ? 220 : 255;
            data[offset + 1] = isDot ? 38 : 255;
            data[offset + 2] = isDot ? 38 : 255;
            data[offset + 3] = 255;
        }
    }
    return { width: size, height: size, data };
}
function directionIcon(id: string, points: readonly (readonly number[])[]): MapGlDirectionIcon {
    return { id, image: directionIconImage(points), pixelRatio: 2, sdf: true };
}
export function directionIconId(id: string) {
    return `${ROUTE_ARROW_IMAGE_PREFIX}${id}`;
}
export function linePatternId(id: string) {
    return `${LINE_PATTERN_IMAGE_PREFIX}${id}`;
}
function dotPatternImage(size: number, radius: number, phase: number) {
    return patternImage(size, (x, y) => {
        const center = size / 2;
        const shiftedX = (x + phase * size) % size;
        return Math.hypot(shiftedX - center, y - center) <= radius;
    });
}
function stripePatternImage(size: number, phase: number) {
    return patternImage(size, (x, y) => ((x + y + phase * size) % size < size * 0.32));
}
function patternImage(size: number, visible: (x: number, y: number) => boolean) {
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
            const offset = (y * size + x) * 4;
            data[offset] = 255;
            data[offset + 1] = 255;
            data[offset + 2] = 255;
            data[offset + 3] = visible(x, y) ? 235 : 0;
        }
    }
    return { width: size, height: size, data };
}
// The Mapbox SDF shader places the edge at 0.75 with an eight-pixel distance range.
// Use distance, not coverage alpha, to keep corners and optional halos consistent.
function signedDistanceAlpha(distance: number): number {
    return Math.round(Math.max(0, Math.min(255, 255 * (0.75 + distance / 8))));
}
function directionIconImage(points: readonly (readonly number[])[]) {
    const size = 48;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
            const inside = pointInPolygon(x + 0.5, y + 0.5, points);
            const distance = polygonDistance(x + 0.5, y + 0.5, points);
            const alpha = signedDistanceAlpha(inside ? distance : -distance);
            const index = (y * size + x) * 4;
            data[index] = 255;
            data[index + 1] = 255;
            data[index + 2] = 255;
            data[index + 3] = alpha;
        }
    }
    return { width: size, height: size, data };
}
function pointInPolygon(x: number, y: number, points: readonly (readonly number[])[]) {
    let inside = false;
    for (let index = 0, previous = points.length - 1; index < points.length; previous = index, index += 1) {
        const currentPoint = points[index];
        const previousPoint = points[previous];
        if (!currentPoint || !previousPoint)
            continue;
        const [currentX = 0, currentY = 0] = currentPoint;
        const [previousX = 0, previousY = 0] = previousPoint;
        if ((currentY > y) !== (previousY > y)
            && x < ((previousX - currentX) * (y - currentY)) / (previousY - currentY) + currentX) {
            inside = !inside;
        }
    }
    return inside;
}
function polygonDistance(x: number, y: number, points: readonly (readonly number[])[]) {
    let distance = Number.POSITIVE_INFINITY;
    for (let index = 0; index < points.length; index += 1) {
        const start = points[index];
        const end = points[(index + 1) % points.length];
        if (!start || !end)
            continue;
        distance = Math.min(distance, pointToSegmentDistance({ x, y }, { x: start[0] ?? 0, y: start[1] ?? 0 }, { x: end[0] ?? 0, y: end[1] ?? 0 }));
    }
    return distance;
}
