import { coordinateDistanceMeters, type Coordinate, type RouteDocument } from '@the-mapper/engine';
import type { RouteAlternativeOverlay } from '@the-mapper/renderer';
import type { MapGlWaypointStyle } from './map-gl-renderer';
import { lineProgressRanges } from './route-line-style';
export type WaypointRequests = WeakMap<RouteDocument['segments'][number]['geometry'], {
    start: Coordinate;
    end: Coordinate;
}>;
export function toLngLat(coordinate: Coordinate): [
    number,
    number
] {
    return [coordinate.longitude, coordinate.latitude];
}
export function allCoordinates(document: RouteDocument): Coordinate[] {
    const segmentCoordinates = document.segments.flatMap(({ geometry }) => geometry.coordinates);
    return segmentCoordinates.length > 0
        ? segmentCoordinates
        : document.waypoints.map(({ coordinate }) => coordinate);
}
export function routeGeoJson(document: RouteDocument) {
    const connectedLines: Array<{
        id: string;
        coordinates: Coordinate[];
    }> = [];
    for (const { id, geometry } of document.segments) {
        if (geometry.coordinates.length < 2)
            continue;
        const coordinates = [...geometry.coordinates];
        const previousLine = connectedLines.at(-1);
        const previousEnd = previousLine?.coordinates.at(-1);
        const nextStart = coordinates[0];
        if (previousLine && previousEnd && nextStart && coordinatesMatch(previousEnd, nextStart)) {
            previousLine.coordinates.push(...coordinates.slice(1));
        }
        else {
            connectedLines.push({ id, coordinates });
        }
    }
    const ranges = lineProgressRanges(connectedLines.map(line => line.coordinates));
    return {
        type: "FeatureCollection" as const,
        features: connectedLines.map(({ id, coordinates }, index) => ({
            type: "Feature" as const,
            id,
            properties: {
                segmentId: id,
                routePart: index,
                progressStart: ranges[index]!.start,
                progressEnd: ranges[index]!.end,
                label: document.labels?.routeName === true && index === 0
                    ? activeRouteName(document)
                    : "",
            },
            geometry: {
                type: "LineString" as const,
                coordinates: coordinates.map(toLngLat),
            },
        })),
    };
}
export function activeRouteName(document: RouteDocument) {
    return document.variants?.find(({ id }) => id === document.activeVariantId)?.name ?? document.name;
}
function coordinatesMatch(left: Coordinate, right: Coordinate) {
    const tolerance = 1e-7;
    return Math.abs(left.latitude - right.latitude) < tolerance
        && Math.abs(left.longitude - right.longitude) < tolerance;
}
export function alternativeGeoJson(alternatives: readonly RouteAlternativeOverlay[]) {
    return {
        type: "FeatureCollection" as const,
        features: alternatives.flatMap(({ id, geometry, interactive = true, placement = "below-route", label, color, opacity, width, decoration, decorationColor, style }) => (geometry.coordinates.length < 2 ? [] : [{
                type: "Feature" as const,
                id,
                properties: {
                    alternativeId: id,
                    interactive,
                    placement,
                    label: label ?? "",
                    color: style?.color ?? color ?? "#64748b",
                    opacity: (style?.gradient?.length ?? 0) >= 2 || style?.pattern?.id || style?.dash ? 0 : style?.opacity ?? opacity ?? 0.62,
                    casingOpacity: style?.dash ? 0 : (style?.opacity ?? opacity ?? 1) * 0.72,
                    width: style?.width ?? width ?? 4,
                    decoration: decoration ?? "",
                    decorationColor: decorationColor ?? "#422006",
                },
                geometry: {
                    type: "LineString" as const,
                    coordinates: geometry.coordinates.map(toLngLat),
                },
            }])),
    };
}
export function lineDragGeoJson(document: RouteDocument, segmentId: string, coordinate: Coordinate) {
    const geometry = document.segments.find(({ id }) => id === segmentId)?.geometry;
    const start = geometry?.coordinates[0];
    const end = geometry?.coordinates.at(-1);
    if (!start || !end)
        return emptyLineGeoJson();
    return {
        type: "Feature" as const,
        properties: {},
        geometry: {
            type: "LineString" as const,
            coordinates: [start, coordinate, end].map(toLngLat),
        },
    };
}
export function emptyLineGeoJson() {
    return {
        type: "FeatureCollection" as const,
        features: [],
    };
}
export function segmentGeoJson(document: RouteDocument) {
    return {
        type: "FeatureCollection" as const,
        features: document.segments.map(({ id, geometry }) => ({
            type: "Feature" as const,
            id,
            properties: { segmentId: id },
            geometry: {
                type: "LineString" as const,
                coordinates: geometry.coordinates.map(toLngLat),
            },
        })),
    };
}
// Pair immutable routed legs with the stop requests that produced them. A moved
// stop must stay at its new position while its old geometry is being replaced.
export function routedWaypointCoordinates(document: RouteDocument, requests: WaypointRequests) {
    const waypoints = new Map(document.waypoints.map(w => [w.id, w.coordinate]));
    const positions = new Map(waypoints), distances = new Map<string, number>();
    for (const segment of document.segments) {
        const start = waypoints.get(segment.startWaypointId), end = waypoints.get(segment.endWaypointId);
        if (!start || !end)
            continue;
        let original = requests.get(segment.geometry);
        if (!original) {
            original = { start, end };
            requests.set(segment.geometry, original);
        }
        for (const [id, requested, previous, endpoint] of [
            [segment.startWaypointId, start, original.start, segment.geometry.coordinates[0]],
            [segment.endWaypointId, end, original.end, segment.geometry.coordinates.at(-1)],
        ] as const) {
            if (!endpoint || requested.longitude !== previous.longitude || requested.latitude !== previous.latitude)
                continue;
            const distance = coordinateDistanceMeters(requested, endpoint);
            if (distance < (distances.get(id) ?? Infinity)) {
                positions.set(id, endpoint);
                distances.set(id, distance);
            }
        }
    }
    return positions;
}
export function waypointGeoJson(document: RouteDocument, movedWaypointId?: string, movedCoordinate?: [
    number,
    number
], style: MapGlWaypointStyle = {}, requests: WaypointRequests = new WeakMap()) {
    const positions = routedWaypointCoordinates(document, requests);
    return {
        type: "FeatureCollection" as const,
        features: document.waypoints.map((waypoint, index) => {
            const last = index === document.waypoints.length - 1;
            const kind = document.closed && index === 0
                ? "loop"
                : index === 0
                    ? "start"
                    : last && !document.closed
                        ? "finish"
                        : "via";
            const appearance = waypointAppearance(kind, style, document.style.color);
            return {
                type: "Feature" as const,
                id: waypoint.id,
                properties: {
                    ...appearance,
                    kind,
                    name: waypoint.name ?? "",
                    waypointId: waypoint.id,
                },
                geometry: {
                    type: "Point" as const,
                    coordinates: waypoint.id === movedWaypointId && movedCoordinate
                        ? movedCoordinate
                        : toLngLat(positions.get(waypoint.id) ?? waypoint.coordinate),
                },
            };
        }).filter(feature => !style.hideViaPoints || feature.properties.kind !== "via"),
    };
}
function waypointAppearance(kind: "start" | "finish" | "loop" | "via", style: MapGlWaypointStyle, routeColor?: string) {
    const endpointRadius = style.endpointRadius ?? 10;
    switch (kind) {
        case "start":
            return {
                color: style.startColor ?? "#16a34a",
                icon: "▶",
                radius: endpointRadius,
                textColor: "#ffffff",
            };
        case "finish":
            return {
                color: style.finishColor ?? "#dc2626",
                icon: "⚑",
                radius: endpointRadius,
                textColor: "#ffffff",
            };
        case "loop":
            return {
                color: style.loopColor ?? "#2563eb",
                icon: "↻",
                radius: endpointRadius,
                textColor: "#ffffff",
            };
        case "via":
            return {
                color: style.viaColor ?? routeColor ?? "#2563eb",
                icon: "",
                radius: style.viaRadius ?? 3,
                textColor: "#ffffff",
            };
    }
}
