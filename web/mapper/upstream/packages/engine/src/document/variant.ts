import type { RouteMarker } from "./annotations.js";
import type { LineStringGeometry, RouteSegment, Waypoint } from "./geometry.js";
import type { Coordinate } from "../geo/coordinate.js";
import type { RouteLineStyle, RouteSection } from "./style.js";

export type RouteVariantPath = Readonly<{
  closed: boolean;
  geometryLocked: boolean;
  waypoints: readonly Waypoint[];
  segments: readonly RouteSegment[];
  sections: readonly RouteSection[];
  markers: readonly RouteMarker[];
}>;

export type RouteVariant = Readonly<{
  id: string;
  name: string;
  sourceVariantId?: string;
  color?: string;
  style?: RouteLineStyle;
  waypointIds?: readonly string[];
  traversal?: readonly RouteTraversal[];
  closed?: boolean;
  geometryLocked?: boolean;
  sections?: readonly RouteSection[];
  markers?: readonly RouteMarker[];
  branchAssignments?: readonly RouteBranchAssignment[];
  /** Legacy clone representation. Migrated to the shared network when edited. */
  path?: RouteVariantPath;
}>;

export type RouteTraversal = Readonly<{
  segmentId: string;
  direction: "forward" | "reverse";
}>;

export type RouteBranch = Readonly<{
  id: string;
  name: string;
  startWaypointId: string;
  endWaypointId: string;
  waypointIds: readonly string[];
  traversal: readonly RouteTraversal[];
}>;

export type RouteBranchAssignment = Readonly<{
  branchId: string;
  replacedWaypointIds: readonly string[];
  replacedTraversal: readonly RouteTraversal[];
  replacedSections: readonly RouteSection[];
  replacedMarkers: readonly RouteMarker[];
}>;

export type RouteVariantNetwork = Readonly<{
  waypoints: readonly Waypoint[];
  segments: readonly RouteSegment[];
  branches?: readonly RouteBranch[];
}>;

export function routeVariantSegments(
  variant: RouteVariant,
  network?: RouteVariantNetwork,
): RouteSegment[] {
  if (!network || !variant.traversal) return [...(variant.path?.segments ?? [])];
  return variant.traversal.flatMap(({ segmentId, direction }) => {
    const segment = network.segments.find(({ id }) => id === segmentId);
    if (!segment) return [];
    if (direction === "forward") return [segment];
    return [{
      ...segment,
      startWaypointId: segment.endWaypointId,
      endWaypointId: segment.startWaypointId,
      geometry: {
        type: "LineString",
        coordinates: [...segment.geometry.coordinates].reverse(),
      },
      ...(segment.elevations ? { elevations: [...segment.elevations].reverse() } : {}),
    }];
  });
}

export function routeVariantGeometries(
  variant: RouteVariant,
  network?: RouteVariantNetwork,
): LineStringGeometry[] {
  const lines: Coordinate[][] = [];
  for (const segment of routeVariantSegments(variant, network)) {
    const coordinates = segment.geometry.coordinates;
    if (coordinates.length < 2) continue;
    const current = lines.at(-1);
    const previous = current?.at(-1);
    const first = coordinates[0];
    if (
      current
      && previous
      && first
      && previous.latitude === first.latitude
      && previous.longitude === first.longitude
    ) {
      current.push(...coordinates.slice(1));
    } else {
      lines.push([...coordinates]);
    }
  }
  return lines.map((coordinates) => ({ type: "LineString", coordinates }));
}
