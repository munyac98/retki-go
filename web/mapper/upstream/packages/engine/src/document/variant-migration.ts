import type { RouteLineStyle } from "./style.js";
import type { RouteDocument } from "./route-document.js";
import type { RouteSegment, Waypoint } from "./geometry.js";
import { routeVariantSegments, type RouteVariant } from "./variant.js";

export function migrateRouteVariantNetwork(document: RouteDocument): RouteDocument {
  const geometry = migrateGeometry(document);
  const migrated = { ...geometry, style: simpleStyle(geometry.style),
    sections: geometry.sections.map(section => ({...section, ...(section.style ? {style: simpleStyle(section.style)} : {})})),
  };
  if (!migrated.variants?.length) return migrated;
  // Older documents kept comparison styles separate from the active route style.
  // Snapshot inherited values once so switching variants cannot leak another style.
  const variants = migrated.variants.map((variant) => {
    const style = variant.style
      ? { width: migrated.style.width, direction: migrated.style.direction, ...simpleStyle(variant.style) }
      : { ...migrated.style };
    if (variant.style?.color === undefined && variant.color) style.color = variant.color;
    return { ...variant, style, color: style.color,
      sections: variant.sections?.map(section => ({...section, ...(section.style ? {style: simpleStyle(section.style)} : {})})),
    };
  });
  const active = variants.find(({ id }) => id === migrated.activeVariantId);
  return { ...migrated, variants, style: active?.style ?? migrated.style };
}

function migrateGeometry(document: RouteDocument): RouteDocument {
  const variants = document.variants ?? [];
  if (variants.length === 0 || (document.variantNetwork && variants.every(({ path }) => !path))) {
    return document;
  }

  const waypoints: Waypoint[] = [...(document.variantNetwork?.waypoints ?? [])];
  const segments: RouteSegment[] = [...(document.variantNetwork?.segments ?? [])];
  const migrated = variants.map((variant) => migrateVariant(variant, waypoints, segments));
  const network = { waypoints, segments };
  const active = migrated.find(({ id }) => id === document.activeVariantId);
  const migratedDocument = {
    ...document,
    variants: migrated,
    variantNetwork: network,
  };
  if (!active) return migratedDocument;
  return {
    ...migratedDocument,
    closed: active.closed ?? false,
    geometryLocked: active.geometryLocked ?? false,
    waypoints: (active.waypointIds ?? []).flatMap((id) => {
      const waypoint = waypoints.find((candidate) => candidate.id === id);
      return waypoint ? [waypoint] : [];
    }),
    segments: routeVariantSegments(active, network),
    sections: active.sections ?? [],
    markers: active.markers ?? [],
  };
}

function migrateVariant(
  variant: RouteVariant,
  networkWaypoints: Waypoint[],
  networkSegments: RouteSegment[],
): RouteVariant {
  if (!variant.path) return variant;
  const waypointIds = new Map<string, string>();
  for (const waypoint of variant.path.waypoints) {
    const id = reusableId(waypoint, networkWaypoints, variant.id, sameWaypoint);
    waypointIds.set(waypoint.id, id);
    if (!networkWaypoints.some((current) => current.id === id)) {
      networkWaypoints.push({ ...waypoint, id });
    }
  }

  const segmentIds = new Map<string, string>();
  for (const segment of variant.path.segments) {
    const candidate = {
      ...segment,
      startWaypointId: waypointIds.get(segment.startWaypointId) ?? segment.startWaypointId,
      endWaypointId: waypointIds.get(segment.endWaypointId) ?? segment.endWaypointId,
    };
    const id = reusableId(candidate, networkSegments, variant.id, sameSegment);
    segmentIds.set(segment.id, id);
    if (!networkSegments.some((current) => current.id === id)) {
      networkSegments.push({ ...candidate, id });
    }
  }

  return {
    id: variant.id,
    name: variant.name,
    ...(variant.style ? { style: variant.style } : {}),
    ...(variant.sourceVariantId ? { sourceVariantId: variant.sourceVariantId } : {}),
    ...(variant.color === undefined ? {} : { color: variant.color }),
    waypointIds: variant.path.waypoints.map(({ id }) => waypointIds.get(id) ?? id),
    traversal: variant.path.segments.map(({ id }) => ({
      segmentId: segmentIds.get(id) ?? id,
      direction: "forward",
    })),
    closed: variant.path.closed,
    geometryLocked: variant.path.geometryLocked,
    sections: variant.path.sections.map((section) => ({
      ...section,
      start: { ...section.start, segmentId: segmentIds.get(section.start.segmentId) ?? section.start.segmentId },
      end: { ...section.end, segmentId: segmentIds.get(section.end.segmentId) ?? section.end.segmentId },
    })),
    markers: variant.path.markers.map((marker) => ({
      ...marker,
      anchor: { ...marker.anchor, segmentId: segmentIds.get(marker.anchor.segmentId) ?? marker.anchor.segmentId },
    })),
  };
}

function reusableId<T extends Readonly<{ id: string }>>(
  value: T,
  existing: readonly T[],
  variantId: string,
  equals: (left: T, right: T) => boolean,
) {
  const sameId = existing.find(({ id }) => id === value.id);
  if (!sameId || equals(sameId, value)) return value.id;
  let candidate = `${variantId}:${value.id}`;
  let suffix = 2;
  while (existing.some(({ id }) => id === candidate)) candidate = `${variantId}:${value.id}:${suffix++}`;
  return candidate;
}

function sameWaypoint(left: Waypoint, right: Waypoint) {
  return left.coordinate.latitude === right.coordinate.latitude
    && left.coordinate.longitude === right.coordinate.longitude
    && left.name === right.name
    && JSON.stringify(left.data) === JSON.stringify(right.data);
}

function sameSegment(left: RouteSegment, right: RouteSegment) {
  return left.startWaypointId === right.startWaypointId
    && left.endWaypointId === right.endWaypointId
    && JSON.stringify(left.geometry) === JSON.stringify(right.geometry);
}

/** Keep only supported appearance fields at document boundaries. */
function simpleStyle(style: RouteLineStyle): RouteLineStyle {
  const fields: readonly (keyof RouteLineStyle)[] = ["color", "casingColor", "gradientColor", "gradientColors", "gradientMode", "colorBy", "dash", "direction", "opacity", "pattern", "width"];
  return Object.fromEntries(fields.filter(key => style[key] !== undefined).map(key => [key, style[key]]));
}
