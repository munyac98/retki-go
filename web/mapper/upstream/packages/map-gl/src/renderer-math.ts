export function pointToSegmentDistance(point: Readonly<{
    x: number;
    y: number;
}>, start: Readonly<{
    x: number;
    y: number;
}>, end: Readonly<{
    x: number;
    y: number;
}>) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    const ratio = lengthSquared === 0
        ? 0
        : Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
    return Math.hypot(point.x - (start.x + ratio * dx), point.y - (start.y + ratio * dy));
}
