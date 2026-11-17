import { castDraft, type Draft } from "immer";
import type { RouteAnnotationType, RouteMarker } from "../document/annotations.js";
import type { RouteSegment, Waypoint } from "../document/geometry.js";
import type { RouteAnchor, RouteLineStyle, RouteSection } from "../document/style.js";
import type { RouteDocument } from "../document/route-document.js";
import type { JsonObject } from "../extensions/extension-data.js";
import { lineCoordinateAt, nearestLineOffset, sliceLine } from "../geo/line-position.js";
import { coordinateDistanceMeters, lineDistanceMeters } from "../metrics/route-metrics.js";
import type { RouteEditorCommand } from "./command.js";
import { RouteEditorError } from "./error.js";
import {
  applyVariantBranchAssignment,
  removeVariantBranchAssignment,
} from "./variant-branch-assignment.js";

export type CommandContext = Readonly<{
  createId: () => string;
  now: () => string;
}>;

type CommandOf<Type extends RouteEditorCommand["type"]> = Extract<
  RouteEditorCommand,
  { type: Type }
>;

const SHARED_GEOMETRY_TOLERANCE_METERS = 10;

export function applyEditorCommand(
  document: Draft<RouteDocument>,
  command: RouteEditorCommand,
  context: CommandContext,
) {
  if (requiresVariantIsolation(command)) isolateInactiveVariants(document, context);
  const changed = applyChange(document, command, context);
  if (changed) {
    syncActiveVariant(document);
    document.updatedAt = context.now();
  }
  return changed;
}

function requiresVariantIsolation(command: RouteEditorCommand) {
  return command.type === "waypoint.move"
    || command.type === "waypoint.insert"
    || command.type === "segments.replace";
}

function isolateInactiveVariants(
  document: Draft<RouteDocument>,
  context: CommandContext,
) {
  const active = document.variants?.find(({ id }) => id === document.activeVariantId);
  const network = document.variantNetwork;
  const inactive = document.variants?.filter(({ id }) => id !== document.activeVariantId) ?? [];
  if (!active || !network || inactive.length === 0) return;

  const activeWaypointIds = new Set(active.waypointIds ?? []);
  const activeSegmentIds = new Set(active.traversal?.map(({ segmentId }) => segmentId));
  const inactiveWaypointIds = new Set(inactive.flatMap(({ waypointIds }) => waypointIds ?? []));
  const inactiveSegmentIds = new Set(inactive.flatMap(({ traversal }) => (
    traversal?.map(({ segmentId }) => segmentId) ?? []
  )));
  const sharesGraph = [...inactiveWaypointIds].some((id) => activeWaypointIds.has(id))
    || [...inactiveSegmentIds].some((id) => activeSegmentIds.has(id));
  if (!sharesGraph) return;

  const waypointIds = new Map<string, string>();
  const segmentIds = new Map<string, string>();
  for (const id of inactiveWaypointIds) waypointIds.set(id, context.createId());
  for (const id of inactiveSegmentIds) segmentIds.set(id, context.createId());

  const clonedWaypoints = network.waypoints.flatMap((waypoint) => {
    const id = waypointIds.get(waypoint.id);
    return id ? [{ ...waypoint, id }] : [];
  });
  const clonedSegments = network.segments.flatMap((segment) => {
    const id = segmentIds.get(segment.id);
    if (!id) return [];
    return [{
      ...segment,
      id,
      startWaypointId: waypointIds.get(segment.startWaypointId) ?? segment.startWaypointId,
      endWaypointId: waypointIds.get(segment.endWaypointId) ?? segment.endWaypointId,
    }];
  });
  network.waypoints.push(...castDraft(clonedWaypoints));
  network.segments.push(...castDraft(clonedSegments));

  for (const variant of inactive) {
    variant.waypointIds = variant.waypointIds?.map((id) => waypointIds.get(id) ?? id);
    variant.traversal = variant.traversal?.map((traversal) => ({
      ...traversal,
      segmentId: segmentIds.get(traversal.segmentId) ?? traversal.segmentId,
    }));
    variant.sections = variant.sections?.map((section) => ({
      ...section,
      start: {
        ...section.start,
        segmentId: segmentIds.get(section.start.segmentId) ?? section.start.segmentId,
      },
      end: {
        ...section.end,
        segmentId: segmentIds.get(section.end.segmentId) ?? section.end.segmentId,
      },
    }));
    variant.markers = variant.markers?.map((marker) => ({
      ...marker,
      anchor: {
        ...marker.anchor,
        segmentId: segmentIds.get(marker.anchor.segmentId) ?? marker.anchor.segmentId,
      },
    }));
  }
}

function applyChange(
  document: Draft<RouteDocument>,
  command: RouteEditorCommand,
  context: CommandContext,
): boolean {
  switch (command.type) {
    case "route.rename":
      return renameRoute(document, command);
    case "route.style.update":
      return updateRouteStyle(document, command);
    case "route.labels.update":
      return updateRouteLabels(document, command);
    case "route.extension.set":
      return setRouteExtension(document, command);
    case "route.reverse":
      return reverseRoute(document);
    case "route.closeLoop":
      return closeLoop(document, command, context);
    case "route.openLoop":
      return openLoop(document);
    case "route.clear":
      return clearRoute(document);
    case "route.geometryLock":
      return setGeometryLock(document, command);
    case "variant.add":
      return addVariant(document, command, context);
    case "variant.update":
      return updateVariant(document, command);
    case "variant.select":
      return selectVariant(document, command);
    case "variant.remove":
      return removeVariant(document, command);
    case "variant.branch.add":
      return addVariantBranch(document, command, context);
    case "variant.branch.assign":
      return assignVariantBranch(document, command);
    case "variant.branch.unassign":
      return unassignVariantBranch(document, command);
    case "waypoint.add":
      return addWaypoint(document, command, context);
    case "waypoint.insert":
      return insertWaypoint(document, command, context);
    case "waypoint.move":
      return moveWaypoint(document, command);
    case "waypoint.remove":
      return removeWaypoint(document, command);
    case "waypoint.reorder":
      return reorderWaypoint(document, command);
    case "annotationType.add":
      return addAnnotationType(document, command, context);
    case "annotationType.update":
      return updateAnnotationType(document, command);
    case "annotationType.remove":
      return removeAnnotationType(document, command);
    case "marker.add":
      return addMarker(document, command, context);
    case "marker.update":
      return updateMarker(document, command);
    case "marker.variants.set":
      return setMarkerVariants(document, command);
    case "marker.remove":
      return removeMarker(document, command);
    case "section.add":
      return addSection(document, command, context);
    case "section.addRange":
      return addSectionRange(document, command, context);
    case "section.update":
      return updateSection(document, command);
    case "section.variants.set":
      return setSectionVariants(document, command);
    case "section.remove":
      return removeSection(document, command);
    case "segments.replace":
      return replaceSegments(document, command);
    default:
      return assertNever(command);
  }
}

function setRouteExtension(
  document: Draft<RouteDocument>,
  command: CommandOf<"route.extension.set">,
) {
  const pluginId = command.pluginId.trim();
  const extensionDocument = document as unknown as {
    extensions?: Record<string, JsonObject>;
  };
  if (!pluginId) {
    throw new RouteEditorError("invalid_plugin_id", "A route extension needs a plugin id.");
  }
  if (command.value === null) {
    if (extensionDocument.extensions?.[pluginId] === undefined) return false;
    delete extensionDocument.extensions[pluginId];
    if (Object.keys(extensionDocument.extensions).length === 0) {
      delete extensionDocument.extensions;
    }
    return true;
  }
  extensionDocument.extensions ??= {};
  extensionDocument.extensions[pluginId] = command.value;
  return true;
}

function addVariant(
  document: Draft<RouteDocument>,
  command: CommandOf<"variant.add">,
  context: CommandContext,
) {
  const name = command.name.trim();
  if (!name) {
    throw new RouteEditorError("invalid_variant_name", "Variant name cannot be empty.");
  }
  document.variants ??= [];
  ensureVariantNetwork(document);
  const sourceVariantId = command.path ? undefined : document.activeVariantId;
  if (command.path) {
    const path = command.path;
    if (path.waypoints.length<2 || path.waypoints.length>600 || !path.segments.length) throw new RouteEditorError("invalid_route_segment","A route option needs a complete path.");
    document.closed=path.closed; document.geometryLocked=path.geometryLocked;
    document.waypoints=castDraft([...path.waypoints]); document.segments=castDraft([...path.segments]);
    document.sections=castDraft([...path.sections]); document.markers=castDraft([...path.markers]);
  }
  const id = context.createId();
  document.variants.push({
    id,
    name,
    ...(sourceVariantId === undefined ? {} : { sourceVariantId }),
    ...captureVariant(document),
    style: { ...document.style, ...(command.color ? { color: command.color } : {}) },
    color: command.color ?? document.style.color,
  });
  document.activeVariantId = id;
  document.style = { ...document.variants.at(-1)!.style };
  return true;
}

function updateVariant(
  document: Draft<RouteDocument>,
  command: CommandOf<"variant.update">,
) {
  const variant = findVariant(document, command.variantId);
  let changed = false;
  if (command.name !== undefined) {
    const name = command.name.trim();
    if (!name) {
      throw new RouteEditorError("invalid_variant_name", "Variant name cannot be empty.");
    }
    if (variant.name !== name) {
      variant.name = name;
      changed = true;
    }
  }
  if (command.color === null && variant.color !== undefined) {
    delete variant.color;
    if (variant.style) delete variant.style.color;
    changed = true;
  }
  if (typeof command.color === "string" && variant.color !== command.color) {
    variant.color = command.color;
    variant.style ??= {};
    variant.style.color = command.color;
    changed = true;
  }
  if (command.style) {
    const entries = Object.entries(command.style) as [keyof typeof command.style, unknown][];
    if (entries.some(([key, value]) => variant.style?.[key] !== value)) {
      variant.style ??= {};
      Object.assign(variant.style, castDraft(command.style));
      if (typeof command.style.color === "string") variant.color = command.style.color;
      changed = true;
    }
  }
  if (changed && document.activeVariantId === variant.id) {
    document.style = { ...variant.style };
    if (variant.color) document.style.color = variant.color;
  }
  return changed;
}

function selectVariant(
  document: Draft<RouteDocument>,
  command: CommandOf<"variant.select">,
) {
  if (document.activeVariantId === command.variantId) return false;
  const variant = findVariant(document, command.variantId);
  alignSharedAnnotations(document, variant);
  document.activeVariantId = variant.id;
  restoreVariant(document, variant);
  return true;
}

function alignSharedAnnotations(
  document: Draft<RouteDocument>,
  variant: ReturnType<typeof findVariant>,
) {
  for (const target of variant.sections ?? []) {
    const source = document.sections.find(({ id }) => id === target.id);
    if (!source) continue;
    const start = variantAnchorOnSharedGeometry(document, variant, source.start);
    const end = variantAnchorOnSharedGeometry(document, variant, source.end);
    if (!start || !end) continue;
    const anchors = normalizeVariantAnchorOrder(variant, start, end);
    target.start = castDraft(anchors[0]);
    target.end = castDraft(anchors[1]);
  }
  for (const target of variant.markers ?? []) {
    const source = document.markers.find(({ id }) => id === target.id);
    if (!source) continue;
    const anchor = variantAnchorOnSharedGeometry(document, variant, source.anchor);
    if (anchor) target.anchor = castDraft(anchor);
  }
}

function removeVariant(
  document: Draft<RouteDocument>,
  command: CommandOf<"variant.remove">,
) {
  const variants = document.variants ?? [];
  const index = variants.findIndex(({ id }) => id === command.variantId);
  if (index === -1) findVariant(document, command.variantId);
  variants.splice(index, 1);
  for (const variant of variants) {
    if (variant.sourceVariantId === command.variantId) delete variant.sourceVariantId;
  }
  if (document.activeVariantId !== command.variantId) {
    pruneVariantNetwork(document);
    return true;
  }
  const replacement = variants[Math.min(index, variants.length - 1)];
  if (replacement) {
    document.activeVariantId = replacement.id;
    restoreVariant(document, replacement);
  } else {
    delete document.activeVariantId;
  }
  pruneVariantNetwork(document);
  return true;
}

function addVariantBranch(
  document: Draft<RouteDocument>,
  command: CommandOf<"variant.branch.add">,
  context: CommandContext,
) {
  const source = findVariant(document, command.sourceVariantId);
  const name = command.name.trim();
  if (!name) throw branchError("A branch variant needs a name.");

  const sourceWaypointIds = source.waypointIds ?? [];
  const startIndex = sourceWaypointIds.indexOf(command.startWaypointId);
  const endIndex = sourceWaypointIds.indexOf(command.endWaypointId);
  if (startIndex === -1 || endIndex <= startIndex) {
    throw branchError("The branch must rejoin at a later waypoint.");
  }
  if (command.legs.length !== command.via.length + 1) {
    throw branchError("The routed branch does not match its shaping points.");
  }

  const network = ensureVariantNetwork(document);
  const variantId = context.createId();
  const viaWaypoints = command.via.map((coordinate) => ({
    id: context.createId(),
    coordinate,
  }));
  network.waypoints.push(...castDraft(viaWaypoints));
  const branchWaypointIds = [
    command.startWaypointId,
    ...viaWaypoints.map(({ id }) => id),
    command.endWaypointId,
  ];
  const branchSegments = command.legs.map((leg, index): RouteSegment => ({
    id: context.createId(),
    startWaypointId: branchWaypointIds[index]!,
    endWaypointId: branchWaypointIds[index + 1]!,
    geometry: leg.geometry,
    source: {
      providerId: command.providerId,
      ...(command.profileId ? { profileId: command.profileId } : {}),
    },
    ...(leg.distanceMeters === undefined ? {} : { distanceMeters: leg.distanceMeters }),
    ...(leg.durationSeconds === undefined ? {} : { durationSeconds: leg.durationSeconds }),
    ...(leg.elevations === undefined ? {} : { elevations: leg.elevations }),
  }));
  network.segments.push(...castDraft(branchSegments));

  const traversal = source.traversal ?? [];
  if (endIndex > traversal.length) {
    throw branchError("The source variant has an incomplete traversal.");
  }
  const nextTraversal = [
    ...traversal.slice(0, startIndex),
    ...branchSegments.map(({ id }) => ({ segmentId: id, direction: "forward" as const })),
    ...traversal.slice(endIndex),
  ];
  const branchTraversal = branchSegments.map(({ id }) => ({
    segmentId: id,
    direction: "forward" as const,
  }));
  const includedSegmentIds = new Set(nextTraversal.map(({ segmentId }) => segmentId));
  const sections = (source.sections ?? []).filter(({ start, end }) => (
    includedSegmentIds.has(start.segmentId) && includedSegmentIds.has(end.segmentId)
  ));
  const markers = (source.markers ?? []).filter(({ anchor }) => (
    includedSegmentIds.has(anchor.segmentId)
  ));
  network.branches ??= [];
  network.branches.push(castDraft({
    id: variantId,
    name,
    startWaypointId: command.startWaypointId,
    endWaypointId: command.endWaypointId,
    waypointIds: branchWaypointIds,
    traversal: branchTraversal,
  }));
  const inheritedAssignments = (source.branchAssignments ?? []).filter(({ branchId }) => {
    const branch = network.branches?.find(({ id }) => id === branchId);
    return branch?.traversal.every(({ segmentId }) => includedSegmentIds.has(segmentId));
  });
  const variant = {
    id: variantId,
    name,
    sourceVariantId: source.id,
    style: { ...source.style, ...(command.color ? { color: command.color } : {}) },
    color: command.color ?? source.style?.color ?? source.color,
    waypointIds: [
      ...sourceWaypointIds.slice(0, startIndex + 1),
      ...viaWaypoints.map(({ id }) => id),
      ...sourceWaypointIds.slice(endIndex),
    ],
    traversal: nextTraversal,
    closed: source.closed ?? false,
    geometryLocked: false,
    sections,
    markers,
    branchAssignments: [
      ...inheritedAssignments,
      {
        branchId: variantId,
        replacedWaypointIds: sourceWaypointIds.slice(startIndex, endIndex + 1),
        replacedTraversal: traversal.slice(startIndex, endIndex),
        replacedSections: (source.sections ?? []).filter((section) => !sections.includes(section)),
        replacedMarkers: (source.markers ?? []).filter((marker) => !markers.includes(marker)),
      },
    ],
  };
  document.variants ??= [];
  document.variants.push(castDraft(variant));
  document.activeVariantId = variantId;
  restoreVariant(document, castDraft(variant));
  return true;
}

function assignVariantBranch(
  document: Draft<RouteDocument>,
  command: CommandOf<"variant.branch.assign">,
) {
  const changed = applyVariantBranchAssignment(document, command.variantId, command.branchId);
  if (changed && document.activeVariantId === command.variantId) {
    restoreVariant(document, findVariant(document, command.variantId));
  }
  return changed;
}

function unassignVariantBranch(
  document: Draft<RouteDocument>,
  command: CommandOf<"variant.branch.unassign">,
) {
  const changed = removeVariantBranchAssignment(document, command.variantId, command.branchId);
  if (changed && document.activeVariantId === command.variantId) {
    restoreVariant(document, findVariant(document, command.variantId));
  }
  return changed;
}

function branchError(message: string) {
  return new RouteEditorError("invalid_variant_branch", message);
}

function findVariant(document: Draft<RouteDocument>, variantId: string) {
  const variant = document.variants?.find(({ id }) => id === variantId);
  if (!variant) {
    throw new RouteEditorError("variant_not_found", `Variant ${variantId} was not found.`);
  }
  return variant;
}

function captureVariant(document: Draft<RouteDocument>) {
  return {
    style: { ...document.style },
    color: document.style.color,
    closed: document.closed,
    geometryLocked: document.geometryLocked,
    waypointIds: document.waypoints.map(({ id }) => id),
    traversal: document.segments.map(({ id }) => ({
      segmentId: id,
      direction: "forward" as const,
    })),
    sections: document.sections,
    markers: document.markers,
  };
}

function restoreVariant(
  document: Draft<RouteDocument>,
  variant: ReturnType<typeof findVariant>,
) {
  const network = ensureVariantNetwork(document);
  document.style = { ...variant.style };
  if (variant.color && !document.style.color) document.style.color = variant.color;
  document.closed = variant.closed ?? false;
  document.geometryLocked = variant.geometryLocked ?? false;
  document.waypoints = castDraft((variant.waypointIds ?? []).flatMap((id) => {
    const waypoint = network.waypoints.find((candidate) => candidate.id === id);
    return waypoint ? [waypoint] : [];
  }));
  document.segments = castDraft((variant.traversal ?? []).flatMap(({ segmentId, direction }) => {
    const segment = network.segments.find(({ id }) => id === segmentId);
    if (!segment) return [];
    return [direction === "forward" ? segment : reverseSegment(segment)];
  }));
  document.sections = castDraft(variant.sections ?? []);
  document.markers = castDraft(variant.markers ?? []);
}

function syncActiveVariant(document: Draft<RouteDocument>) {
  const variant = document.variants?.find(({ id }) => id === document.activeVariantId);
  if (!variant) return;
  const network = ensureVariantNetwork(document);
  const directions = new Map(variant.traversal?.map(({ segmentId, direction }) => (
    [segmentId, direction] as const
  )));
  upsertById(network.waypoints, document.waypoints);
  upsertById(network.segments, document.segments.map((segment) => (
    directions.get(segment.id) === "reverse" ? reverseSegment(segment) : segment
  )));
  Object.assign(variant, castDraft(captureVariant(document)));
  variant.traversal = document.segments.map(({ id }) => ({
    segmentId: id,
    direction: directions.get(id) ?? "forward",
  }));
}

function ensureVariantNetwork(document: Draft<RouteDocument>) {
  document.variantNetwork ??= {
    waypoints: castDraft([...document.waypoints]),
    segments: castDraft([...document.segments]),
  };
  return document.variantNetwork;
}

function pruneVariantNetwork(document: Draft<RouteDocument>) {
  const network = document.variantNetwork;
  const variants = document.variants ?? [];
  if (!network) return;
  if (variants.length === 0) {
    delete document.variantNetwork;
    return;
  }
  const branches = network.branches ?? [];
  const assignments = variants.flatMap((variant) => variant.branchAssignments ?? []);
  const waypointIds = new Set([
    ...variants.flatMap((variant) => variant.waypointIds ?? []),
    ...branches.flatMap(({ waypointIds: ids }) => ids),
    ...assignments.flatMap(({ replacedWaypointIds }) => replacedWaypointIds),
  ]);
  const segmentIds = new Set(variants.flatMap((variant) => (
    variant.traversal?.map(({ segmentId }) => segmentId) ?? []
  )));
  for (const branch of branches) {
    for (const { segmentId } of branch.traversal) segmentIds.add(segmentId);
  }
  for (const assignment of assignments) {
    for (const { segmentId } of assignment.replacedTraversal) segmentIds.add(segmentId);
  }
  network.waypoints = network.waypoints.filter(({ id }) => waypointIds.has(id));
  network.segments = network.segments.filter(({ id }) => segmentIds.has(id));
}

function upsertById<T extends { id: string }>(target: T[], values: readonly T[]) {
  for (const value of values) {
    const index = target.findIndex(({ id }) => id === value.id);
    if (index === -1) target.push(value);
    else target[index] = value;
  }
}

function reverseSegment(segment: Draft<RouteSegment>): Draft<RouteSegment> {
  return castDraft({
    ...segment,
    startWaypointId: segment.endWaypointId,
    endWaypointId: segment.startWaypointId,
    geometry: { ...segment.geometry, coordinates: [...segment.geometry.coordinates].reverse() },
    ...(segment.elevations ? { elevations: [...segment.elevations].reverse() } : {}),
  });
}

function replaceSegments(
  document: Draft<RouteDocument>,
  command: CommandOf<"segments.replace">,
) {
  ensureGeometryEditable(document);
  const waypointIds = new Set(document.waypoints.map(({ id }) => id));
  const invalid = command.segments.find(({ startWaypointId, endWaypointId }) => (
    !waypointIds.has(startWaypointId) || !waypointIds.has(endWaypointId)
  ));
  if (invalid) {
    throw new RouteEditorError(
      "invalid_route_segment",
      `Segment ${invalid.id} references an unknown waypoint.`,
    );
  }

  document.segments = castDraft(command.segments);
  return true;
}

function renameRoute(
  document: Draft<RouteDocument>,
  command: CommandOf<"route.rename">,
) {
  const name = command.name.trim();
  if (!name) {
    throw new RouteEditorError(
      "invalid_route_name",
      "Route name cannot be empty.",
    );
  }
  if (name === document.name) return false;
  document.name = name;
  return true;
}

function updateRouteStyle(
  document: Draft<RouteDocument>,
  command: CommandOf<"route.style.update">,
) {
  Object.assign(document.style, castDraft(command.style));
  return true;
}

function updateRouteLabels(
  document: Draft<RouteDocument>,
  command: CommandOf<"route.labels.update">,
) {
  document.labels ??= {};
  Object.assign(document.labels, command.labels);
  return true;
}

function reverseRoute(document: Draft<RouteDocument>) {
  ensureGeometryEditable(document);
  if (document.waypoints.length < 2) return false;
  document.waypoints.reverse();
  removeSegments(document, new Set(document.segments.map(({ id }) => id)));
  return true;
}

function closeLoop(document: Draft<RouteDocument>, command: CommandOf<"route.closeLoop">, context: CommandContext) {
  ensureGeometryEditable(document);
  if (document.closed) return false;
  if (document.waypoints.length < 2) {
    throw new RouteEditorError(
      "insufficient_waypoints",
      "A loop requires at least two waypoints.",
    );
  }
  document.closed = true;
  if (command.returnLeg) {
    const first = document.waypoints[0]!, last = document.waypoints.at(-1)!;
    document.segments.push(castDraft({id:context.createId(),startWaypointId:last.id,endWaypointId:first.id,...command.returnLeg}));
  }
  return true;
}

function openLoop(document: Draft<RouteDocument>) {
  ensureGeometryEditable(document);
  if (!document.closed) return false;
  document.closed = false;
  const first = document.waypoints[0];
  const last = document.waypoints.at(-1);
  if (first && last) {
    const closingSegmentIds = new Set(
      document.segments
        .filter(({ startWaypointId, endWaypointId }) => (
          startWaypointId === last.id && endWaypointId === first.id
        ))
        .map(({ id }) => id),
    );
    removeSegments(document, closingSegmentIds);
  }
  return true;
}

function clearRoute(document: Draft<RouteDocument>) {
  if (
    !document.closed
    && !document.geometryLocked
    && document.waypoints.length === 0
    && document.segments.length === 0
    && document.sections.length === 0
    && document.markers.length === 0
    && (document.variants?.length ?? 0) === 0
  ) return false;

  document.closed = false;
  document.geometryLocked = false;
  document.waypoints = [];
  document.segments = [];
  document.sections = [];
  document.markers = [];
  document.variants = [];
  delete document.activeVariantId;
  delete document.variantNetwork;
  return true;
}

function setGeometryLock(
  document: Draft<RouteDocument>,
  command: CommandOf<"route.geometryLock">,
) {
  if (document.geometryLocked === command.locked) return false;
  document.geometryLocked = command.locked;
  return true;
}

function addWaypoint(
  document: Draft<RouteDocument>,
  command: CommandOf<"waypoint.add">,
  context: CommandContext,
) {
  ensureGeometryEditable(document);
  const waypoint: Waypoint = {
    id: context.createId(),
    coordinate: command.coordinate,
    ...(command.name === undefined ? {} : { name: command.name }),
    ...(command.data === undefined ? {} : { data: command.data }),
  };
  document.waypoints.push(castDraft(waypoint));
  return true;
}

function insertWaypoint(
  document: Draft<RouteDocument>,
  command: CommandOf<"waypoint.insert">,
  context: CommandContext,
) {
  ensureGeometryEditable(document);
  const segment = document.segments.find(({ id }) => id === command.segmentId);
  if (!segment) {
    throw new RouteEditorError(
      "segment_not_found",
      `Segment ${command.segmentId} was not found.`,
    );
  }
  const startIndex = document.waypoints.findIndex(({ id }) => id === segment.startWaypointId);
  if (startIndex === -1) {
    throw new RouteEditorError(
      "invalid_route_segment",
      `Segment ${segment.id} references an unknown waypoint.`,
    );
  }

  const waypoint: Waypoint = {
    id: context.createId(),
    coordinate: command.coordinate,
    ...(command.name === undefined ? {} : { name: command.name }),
    ...(command.data === undefined ? {} : { data: command.data }),
  };
  document.waypoints.splice(startIndex + 1, 0, castDraft(waypoint));
  splitSegment(document, segment, waypoint, context.createId());
  return true;
}

function splitSegment(
  document: Draft<RouteDocument>,
  segment: Draft<RouteSegment>,
  waypoint: Waypoint,
  secondSegmentId: string,
) {
  const offset = nearestLineOffset(segment.geometry, waypoint.coordinate);
  const firstGeometry = sliceLine(segment.geometry, 0, offset);
  const secondGeometry = sliceLine(segment.geometry, offset, 1);
  const startCoordinate = document.waypoints.find(({ id }) => (
    id === segment.startWaypointId
  ))?.coordinate;
  const endCoordinate = document.waypoints.find(({ id }) => (
    id === segment.endWaypointId
  ))?.coordinate;
  const segmentIndex = document.segments.findIndex(({ id }) => id === segment.id);
  document.segments.splice(segmentIndex, 1,
    castDraft({
      id: segment.id,
      startWaypointId: segment.startWaypointId,
      endWaypointId: waypoint.id,
      geometry: withEndpoint(firstGeometry, waypoint.coordinate, "end", startCoordinate),
      ...(segment.source ? { source: segment.source } : {}),
    }),
    castDraft({
      id: secondSegmentId,
      startWaypointId: waypoint.id,
      endWaypointId: segment.endWaypointId,
      geometry: withEndpoint(secondGeometry, waypoint.coordinate, "start", endCoordinate),
      ...(segment.source ? { source: segment.source } : {}),
    }),
  );
  remapAnchors(document, segment.id, secondSegmentId, offset);
}

function withEndpoint(
  geometry: RouteSegment["geometry"],
  coordinate: Waypoint["coordinate"],
  endpoint: "start" | "end",
  fallback?: Waypoint["coordinate"],
) {
  const coordinates = [...geometry.coordinates];
  if (coordinates.length === 0 && fallback) {
    return {
      type: "LineString" as const,
      coordinates: endpoint === "start" ? [coordinate, fallback] : [fallback, coordinate],
    };
  }
  if (endpoint === "start") coordinates[0] = coordinate;
  else coordinates[coordinates.length - 1] = coordinate;
  return { type: "LineString" as const, coordinates };
}

function remapAnchors(
  document: Draft<RouteDocument>,
  firstSegmentId: string,
  secondSegmentId: string,
  splitOffset: number,
) {
  const anchors = [
    ...document.markers.map(({ anchor }) => anchor),
    ...document.sections.flatMap(({ start, end }) => [start, end]),
  ];
  for (const anchor of anchors) {
    if (anchor.segmentId !== firstSegmentId) continue;
    if (anchor.offset <= splitOffset) {
      anchor.offset = splitOffset === 0 ? 1 : anchor.offset / splitOffset;
    } else {
      anchor.segmentId = secondSegmentId;
      anchor.offset = splitOffset === 1
        ? 0
        : (anchor.offset - splitOffset) / (1 - splitOffset);
    }
  }
}

function moveWaypoint(
  document: Draft<RouteDocument>,
  command: CommandOf<"waypoint.move">,
) {
  ensureGeometryEditable(document);
  const waypoint = document.waypoints.find(
    ({ id }) => id === command.waypointId,
  );
  if (!waypoint) {
    throw new RouteEditorError(
      "waypoint_not_found",
      `Waypoint ${command.waypointId} was not found.`,
    );
  }

  const { latitude, longitude } = command.coordinate;
  if (
    waypoint.coordinate.latitude === latitude
    && waypoint.coordinate.longitude === longitude
  ) return false;

  waypoint.coordinate = castDraft(command.coordinate);
  return true;
}

function removeWaypoint(
  document: Draft<RouteDocument>,
  command: CommandOf<"waypoint.remove">,
) {
  ensureGeometryEditable(document);
  const index = document.waypoints.findIndex(({ id }) => id === command.waypointId);
  if (index === -1) {
    throw new RouteEditorError(
      "waypoint_not_found",
      `Waypoint ${command.waypointId} was not found.`,
    );
  }

  document.waypoints.splice(index, 1);
  const removedSegmentIds = new Set(
    document.segments
      .filter(({ startWaypointId, endWaypointId }) => (
        startWaypointId === command.waypointId || endWaypointId === command.waypointId
      ))
      .map(({ id }) => id),
  );
  removeSegments(document, removedSegmentIds);
  return true;
}

function reorderWaypoint(
  document: Draft<RouteDocument>,
  command: CommandOf<"waypoint.reorder">,
) {
  ensureGeometryEditable(document);
  const fromIndex = document.waypoints.findIndex(({ id }) => id === command.waypointId);
  if (fromIndex === -1) {
    throw new RouteEditorError(
      "waypoint_not_found",
      `Waypoint ${command.waypointId} was not found.`,
    );
  }
  if (!Number.isInteger(command.toIndex) || command.toIndex < 0 || command.toIndex >= document.waypoints.length) {
    throw new RouteEditorError(
      "invalid_waypoint_index",
      `Waypoint index ${command.toIndex} is outside the route.`,
    );
  }
  if (fromIndex === command.toIndex) return false;

  const [waypoint] = document.waypoints.splice(fromIndex, 1);
  if (!waypoint) return false;
  document.waypoints.splice(command.toIndex, 0, waypoint);
  removeSegments(document, new Set(document.segments.map(({ id }) => id)));
  return true;
}

function addAnnotationType(
  document: Draft<RouteDocument>,
  command: CommandOf<"annotationType.add">,
  context: CommandContext,
) {
  const label = command.label.trim();
  if (!label) {
    throw new RouteEditorError("invalid_route_name", "Annotation type label cannot be empty.");
  }
  const annotationType: RouteAnnotationType = {
    id: context.createId(),
    label,
    color: command.color,
    ...(command.icon?.trim() ? { icon: command.icon.trim() } : {}),
    ...(command.markerPresentation ? { markerPresentation: command.markerPresentation } : {}),
  };
  document.annotationTypes.push(castDraft(annotationType));
  return true;
}

function updateAnnotationType(
  document: Draft<RouteDocument>,
  command: CommandOf<"annotationType.update">,
) {
  const annotationType = document.annotationTypes.find(({ id }) => id === command.annotationTypeId);
  if (!annotationType) throw annotationTypeNotFound(command.annotationTypeId);

  let changed = false;
  if (command.label !== undefined) {
    const label = command.label.trim();
    if (!label) {
      throw new RouteEditorError("invalid_route_name", "Annotation type label cannot be empty.");
    }
    if (annotationType.label !== label) {
      annotationType.label = label;
      changed = true;
    }
  }
  if (command.color !== undefined && annotationType.color !== command.color) {
    annotationType.color = command.color;
    changed = true;
  }
  if (command.icon === null && annotationType.icon !== undefined) {
    delete annotationType.icon;
    changed = true;
  }
  if (typeof command.icon === "string") {
    const icon = command.icon.trim();
    if (annotationType.icon !== icon) {
      annotationType.icon = icon;
      changed = true;
    }
  }
  if (command.markerPresentation === null && annotationType.markerPresentation !== undefined) {
    delete annotationType.markerPresentation;
    changed = true;
  } else if (
    command.markerPresentation
    && JSON.stringify(command.markerPresentation) !== JSON.stringify(annotationType.markerPresentation)
  ) {
    annotationType.markerPresentation = castDraft(command.markerPresentation);
    changed = true;
  }
  return changed;
}

function removeAnnotationType(
  document: Draft<RouteDocument>,
  command: CommandOf<"annotationType.remove">,
) {
  const index = document.annotationTypes.findIndex(({ id }) => id === command.annotationTypeId);
  if (index === -1) throw annotationTypeNotFound(command.annotationTypeId);
  const inUse = document.sections.some(({ annotationTypeId }) => (
    annotationTypeId === command.annotationTypeId
  )) || document.markers.some(({ annotationTypeId }) => (
    annotationTypeId === command.annotationTypeId
  ));
  if (inUse) {
    throw new RouteEditorError(
      "annotation_type_in_use",
      `Annotation type ${command.annotationTypeId} is in use.`,
    );
  }
  document.annotationTypes.splice(index, 1);
  return true;
}

function annotationTypeNotFound(annotationTypeId: string) {
  return new RouteEditorError(
    "annotation_type_not_found",
    `Annotation type ${annotationTypeId} was not found.`,
  );
}

function addMarker(
  document: Draft<RouteDocument>,
  command: CommandOf<"marker.add">,
  context: CommandContext,
) {
  validateAnchor(document, command.anchor);
  validateAnnotationType(document, command.annotationTypeId);
  const marker: RouteMarker = {
    id: context.createId(),
    anchor: command.anchor,
    ...(command.kind === undefined ? {} : { kind: command.kind }),
    ...(command.variantScope === undefined ? {} : { variantScope: command.variantScope }),
    ...(command.variantScope === "all" ? {
      variantIds: document.variants?.map(({ id }) => id) ?? [],
    } : {}),
    ...(command.annotationTypeId === undefined ? {} : {
      annotationTypeId: command.annotationTypeId,
    }),
    ...(command.label === undefined ? {} : { label: command.label.trim() }),
    ...(command.presentation ? { presentation: command.presentation } : {}),
  };
  document.markers.push(castDraft(marker));
  if (command.variantScope === "all") addMarkerToInactiveVariants(document, marker);
  return true;
}

function updateMarker(
  document: Draft<RouteDocument>,
  command: CommandOf<"marker.update">,
) {
  const marker = document.markers.find(({ id }) => id === command.markerId);
  if (!marker) {
    throw new RouteEditorError("marker_not_found", `Marker ${command.markerId} was not found.`);
  }
  let changed = false;
  if (command.kind === null && marker.kind !== undefined) {
    delete marker.kind;
    changed = true;
  } else if (typeof command.kind === "string" && command.kind !== marker.kind) {
    marker.kind = command.kind;
    changed = true;
  }
  if (command.anchor) {
    validateAnchor(document, command.anchor);
    if (
      marker.anchor.segmentId !== command.anchor.segmentId
      || marker.anchor.offset !== command.anchor.offset
    ) {
      marker.anchor = castDraft(command.anchor);
      changed = true;
    }
  }
  if (command.annotationTypeId === null && marker.annotationTypeId !== undefined) {
    delete marker.annotationTypeId;
    changed = true;
  } else if (
    typeof command.annotationTypeId === "string"
    && command.annotationTypeId !== marker.annotationTypeId
  ) {
    validateAnnotationType(document, command.annotationTypeId);
    marker.annotationTypeId = command.annotationTypeId;
    changed = true;
  }
  if (command.label === null && marker.label !== undefined) {
    delete marker.label;
    changed = true;
  } else if (typeof command.label === "string") {
    const label = command.label.trim();
    if (marker.label !== label) {
      marker.label = label;
      changed = true;
    }
  }
  if (command.presentation === null && marker.presentation !== undefined) {
    delete marker.presentation;
    changed = true;
  } else if (
    command.presentation
    && JSON.stringify(command.presentation) !== JSON.stringify(marker.presentation)
  ) {
    marker.presentation = castDraft(command.presentation);
    changed = true;
  }
  if (command.data === null && marker.data !== undefined) {
    delete marker.data;
    changed = true;
  } else if (command.data && JSON.stringify(command.data) !== JSON.stringify(marker.data)) {
    marker.data = command.data;
    changed = true;
  }
  if (changed) updateMarkerInInactiveVariants(document, marker);
  return changed;
}

function setMarkerVariants(
  document: Draft<RouteDocument>,
  command: CommandOf<"marker.variants.set">,
) {
  const marker = document.markers.find(({ id }) => id === command.markerId);
  if (!marker) {
    throw new RouteEditorError("marker_not_found", `Marker ${command.markerId} was not found.`);
  }
  const variants = document.variants ?? [];
  const variantIds = new Set(command.variantIds);
  for (const variantId of variantIds) findVariant(document, variantId);
  const offset = markerOffset(document.segments, marker.anchor);
  if (offset === undefined) {
    throw new RouteEditorError("invalid_route_anchor", "Marker anchor must be on the route.");
  }
  const appliesToAll = variants.length > 0 && variantIds.size === variants.length;
  const template = {
    ...marker,
    variantIds: [...variantIds],
    ...(appliesToAll ? { variantScope: "all" as const } : {}),
  };
  if (!appliesToAll) delete template.variantScope;

  for (const variant of variants) {
    const existing = variant.markers?.find(({ id }) => id === marker.id);
    if (!variantIds.has(variant.id)) {
      if (existing) variant.markers = variant.markers?.filter(({ id }) => id !== marker.id);
      continue;
    }
    const anchor = variant.id === document.activeVariantId
      ? marker.anchor
      : variantAnchorsAtOffsets(document, variant, [offset, offset], [marker.anchor, marker.anchor])?.[0];
    if (!anchor) {
      throw new RouteEditorError("invalid_route_anchor", `Marker could not be placed on route ${variant.name}.`);
    }
    const next = castDraft({ ...template, anchor });
    if (existing) {
      Object.assign(existing, next);
      if (!appliesToAll) delete existing.variantScope;
    } else {
      variant.markers ??= [];
      variant.markers.push(next);
    }
  }
  if (appliesToAll) marker.variantScope = "all";
  else if (marker.variantScope !== undefined) delete marker.variantScope;
  marker.variantIds = [...variantIds];
  return true;
}

function removeMarker(
  document: Draft<RouteDocument>,
  command: CommandOf<"marker.remove">,
) {
  const index = document.markers.findIndex(({ id }) => id === command.markerId);
  if (index === -1) {
    throw new RouteEditorError("marker_not_found", `Marker ${command.markerId} was not found.`);
  }
  const [marker] = document.markers.splice(index, 1);
  if (marker?.variantIds) {
    for (const variant of document.variants ?? []) {
      if (variant.id !== document.activeVariantId) {
        variant.markers = variant.markers?.filter(({ id }) => id !== marker.id);
      }
    }
  }
  return true;
}

function addMarkerToInactiveVariants(document: Draft<RouteDocument>, marker: RouteMarker) {
  const offset = markerOffset(document.segments, marker.anchor);
  if (offset === undefined) return;
  for (const variant of document.variants ?? []) {
    if (variant.id === document.activeVariantId) continue;
    const anchor = variantAnchorsAtOffsets(
      document,
      variant,
      [offset, offset],
      [marker.anchor, marker.anchor],
    )?.[0];
    if (!anchor) continue;
    variant.markers ??= [];
    variant.markers.push(castDraft({ ...marker, anchor }));
  }
}

function updateMarkerInInactiveVariants(
  document: Draft<RouteDocument>,
  marker: Draft<RouteMarker>,
) {
  if (!marker.variantIds) return;
  const offset = markerOffset(document.segments, marker.anchor);
  if (offset === undefined) return;
  for (const variant of document.variants ?? []) {
    if (variant.id === document.activeVariantId) continue;
    if (!marker.variantIds.includes(variant.id)) continue;
    const existing = variant.markers?.find(({ id }) => id === marker.id);
    const anchor = variantAnchorsAtOffsets(
      document,
      variant,
      [offset, offset],
      [marker.anchor, marker.anchor],
    )?.[0];
    if (!existing || !anchor) continue;
    Object.assign(existing, castDraft({ ...marker, anchor }));
    if (marker.variantScope === undefined) delete existing.variantScope;
  }
}

function markerOffset(segments: readonly RouteSegment[], anchor: RouteAnchor) {
  const lengths = segments.map(({ geometry }) => lineDistanceMeters(geometry));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const index = segments.findIndex(({ id }) => id === anchor.segmentId);
  if (total === 0 || index === -1) return undefined;
  const before = lengths.slice(0, index).reduce((sum, length) => sum + length, 0);
  return (before + (lengths[index] ?? 0) * anchor.offset) / total;
}

function validateAnnotationType(
  document: Draft<RouteDocument>,
  annotationTypeId: string | undefined,
) {
  if (
    annotationTypeId !== undefined
    && !document.annotationTypes.some(({ id }) => id === annotationTypeId)
  ) throw annotationTypeNotFound(annotationTypeId);
}

function validateAnchor(document: Draft<RouteDocument>, anchor: RouteAnchor) {
  if (
    !document.segments.some(({ id }) => id === anchor.segmentId)
    || !validOffset(anchor.offset)
  ) throw new RouteEditorError("invalid_route_anchor", "Marker anchor must be on the route.");
}

function addSection(
  document: Draft<RouteDocument>,
  command: CommandOf<"section.add">,
  context: CommandContext,
) {
  if (!document.segments.some(({ id }) => id === command.segmentId)) {
    throw new RouteEditorError(
      "segment_not_found",
      `Segment ${command.segmentId} was not found.`,
    );
  }
  return insertSection(document, {
    start: { segmentId: command.segmentId, offset: 0 },
    end: { segmentId: command.segmentId, offset: 1 },
    annotationTypeId: command.annotationTypeId,
    name: command.name,
    style: command.style,
    variantScope: command.variantScope,
  }, context);
}

function addSectionRange(
  document: Draft<RouteDocument>,
  command: CommandOf<"section.addRange">,
  context: CommandContext,
) {
  return insertSection(document, command, context);
}

function insertSection(
  document: Draft<RouteDocument>,
  input: Readonly<{
    start: RouteAnchor;
    end: RouteAnchor;
    annotationTypeId?: string;
    name?: string;
    style?: RouteLineStyle;
    variantScope?: "all";
  }>,
  context: CommandContext,
) {
  const [start, end] = normalizeAnchors(document, input.start, input.end);
  if (
    input.annotationTypeId !== undefined
    && !document.annotationTypes.some(({ id }) => id === input.annotationTypeId)
  ) throw annotationTypeNotFound(input.annotationTypeId);
  const section: RouteSection = {
    id: context.createId(),
    start,
    end,
    ...(input.annotationTypeId === undefined ? {} : {
      annotationTypeId: input.annotationTypeId,
    }),
    ...(input.name === undefined ? {} : { name: input.name.trim() }),
    ...(input.style === undefined ? {} : { style: input.style }),
    ...(input.variantScope === undefined ? {} : { variantScope: input.variantScope }),
  };
  document.sections.push(castDraft(section));
  if (input.variantScope === "all") {
    addSectionToInactiveVariants(document, section);
  }
  return true;
}

function normalizeAnchors(
  document: Draft<RouteDocument>,
  start: RouteAnchor,
  end: RouteAnchor,
): readonly [RouteAnchor, RouteAnchor] {
  const startIndex = document.segments.findIndex(({ id }) => id === start.segmentId);
  const endIndex = document.segments.findIndex(({ id }) => id === end.segmentId);
  if (
    startIndex === -1
    || endIndex === -1
    || !validOffset(start.offset)
    || !validOffset(end.offset)
  ) {
    throw new RouteEditorError("invalid_route_anchor", "Section anchors must be on the route.");
  }
  const reversed = startIndex > endIndex
    || (startIndex === endIndex && start.offset > end.offset);
  return reversed ? [end, start] : [start, end];
}

function validOffset(offset: number) {
  return Number.isFinite(offset) && offset >= 0 && offset <= 1;
}

function updateSection(
  document: Draft<RouteDocument>,
  command: CommandOf<"section.update">,
) {
  const section = document.sections.find(({ id }) => id === command.sectionId);
  if (!section) {
    throw new RouteEditorError(
      "section_not_found",
      `Section ${command.sectionId} was not found.`,
    );
  }
  let changed = false;
  if (command.start || command.end) {
    const [start, end] = normalizeAnchors(
      document,
      command.start ?? section.start,
      command.end ?? section.end,
    );
    if (
      start.segmentId !== section.start.segmentId
      || start.offset !== section.start.offset
      || end.segmentId !== section.end.segmentId
      || end.offset !== section.end.offset
    ) {
      section.start = castDraft(start);
      section.end = castDraft(end);
      changed = true;
    }
  }
  if (command.name === null && section.name !== undefined) {
    delete section.name;
    changed = true;
  }

  if (typeof command.name === "string") {
    const name = command.name.trim();
    if (section.name !== name) {
      section.name = name;
      changed = true;
    }
  }
  if (command.style) {
    const entries = Object.entries(command.style) as [keyof typeof command.style, unknown][];
    if (entries.some(([key, value]) => section.style?.[key] !== value)) {
      section.style ??= {};
      Object.assign(section.style, castDraft(command.style));
      changed = true;
    }
  }
  if (command.annotationTypeId === null && section.annotationTypeId !== undefined) {
    delete section.annotationTypeId;
    changed = true;
  } else if (
    typeof command.annotationTypeId === "string"
    && command.annotationTypeId !== section.annotationTypeId
  ) {
    if (!document.annotationTypes.some(({ id }) => id === command.annotationTypeId)) {
      throw annotationTypeNotFound(command.annotationTypeId);
    }
    section.annotationTypeId = command.annotationTypeId;
    changed = true;
  }
  if (command.externalReferences !== undefined) {
    const references = command.externalReferences?.map(normalizeExternalReference) ?? [];
    if (!sameExternalReferences(section.externalReferences ?? [], references)) {
      if (references.length === 0) delete section.externalReferences;
      else section.externalReferences = castDraft(references);
      changed = true;
    }
  }
  if (changed && command.applyTo === "linked") {
    updateSectionInInactiveVariants(document, section);
  }
  return changed;
}

function normalizeExternalReference(
  reference: NonNullable<CommandOf<"section.update">["externalReferences"]>[number],
) {
  const providerId = reference.providerId.trim();
  const externalId = reference.externalId.trim();
  const url = reference.url.trim();
  if (!providerId || !externalId || !url) {
    throw new RouteEditorError(
      "invalid_external_reference",
      "External references require a provider, identifier, and URL.",
    );
  }
  return {
    providerId,
    externalId,
    url,
    ...(reference.label?.trim() ? { label: reference.label.trim() } : {}),
  };
}

function sameExternalReferences(
  left: readonly ReturnType<typeof normalizeExternalReference>[],
  right: readonly ReturnType<typeof normalizeExternalReference>[],
) {
  return left.length === right.length && left.every((reference, index) => {
    const candidate = right[index];
    return candidate !== undefined
      && reference.providerId === candidate.providerId
      && reference.externalId === candidate.externalId
      && reference.url === candidate.url
      && reference.label === candidate.label;
  });
}

function setSectionVariants(
  document: Draft<RouteDocument>,
  command: CommandOf<"section.variants.set">,
) {
  const section = document.sections.find(({ id }) => id === command.sectionId);
  if (!section) {
    throw new RouteEditorError(
      "section_not_found",
      `Section ${command.sectionId} was not found.`,
    );
  }
  const variants = document.variants ?? [];
  const variantIds = new Set(command.variantIds);
  for (const variantId of variantIds) findVariant(document, variantId);

  const offsets = sectionOffsets(document.segments, section);
  if (!offsets) {
    throw new RouteEditorError("invalid_route_anchor", "Section anchors must be on the route.");
  }
  const appliesToAll = variants.length > 0 && variantIds.size === variants.length;
  const sectionTemplate = {
    ...section,
    ...(appliesToAll ? { variantScope: "all" as const } : {}),
  };
  if (!appliesToAll) delete sectionTemplate.variantScope;

  for (const variant of variants) {
    const existing = variant.sections?.find(({ id }) => id === section.id);
    if (!variantIds.has(variant.id)) {
      if (existing) variant.sections = variant.sections?.filter(({ id }) => id !== section.id);
      continue;
    }
    const anchors = variant.id === document.activeVariantId
      ? [section.start, section.end] as const
      : variantAnchorsAtOffsets(document, variant, offsets, [section.start, section.end]);
    if (!anchors) {
      throw new RouteEditorError(
        "invalid_route_anchor",
        `Section could not be placed on route ${variant.name}.`,
      );
    }
    const nextSection = castDraft({
      ...sectionTemplate,
      start: anchors[0],
      end: anchors[1],
    });
    if (existing) {
      Object.assign(existing, nextSection);
      if (!appliesToAll) delete existing.variantScope;
    } else {
      variant.sections ??= [];
      variant.sections.push(nextSection);
    }
  }

  const activeVariantId = document.activeVariantId;
  if (activeVariantId && !variantIds.has(activeVariantId)) {
    document.sections = document.sections.filter(({ id }) => id !== section.id);
  } else if (appliesToAll) {
    section.variantScope = "all";
  } else if (section.variantScope !== undefined) {
    delete section.variantScope;
  }
  return true;
}

function removeSection(
  document: Draft<RouteDocument>,
  command: CommandOf<"section.remove">,
) {
  const index = document.sections.findIndex(({ id }) => id === command.sectionId);
  if (index === -1) {
    throw new RouteEditorError(
      "section_not_found",
      `Section ${command.sectionId} was not found.`,
    );
  }
  const [section] = document.sections.splice(index, 1);
  if (section) {
    for (const variant of document.variants ?? []) {
      if (variant.id !== document.activeVariantId) {
        variant.sections = variant.sections?.filter(({ id }) => id !== section.id);
      }
    }
  }
  return true;
}

function addSectionToInactiveVariants(
  document: Draft<RouteDocument>,
  section: RouteSection,
) {
  const offsets = sectionOffsets(document.segments, section);
  if (!offsets) return;
  for (const variant of document.variants ?? []) {
    if (variant.id === document.activeVariantId) continue;
    const anchors = variantAnchorsAtOffsets(document, variant, offsets, [section.start, section.end]);
    if (!anchors) continue;
    variant.sections ??= [];
    variant.sections.push(castDraft({ ...section, start: anchors[0], end: anchors[1] }));
  }
}

function updateSectionInInactiveVariants(
  document: Draft<RouteDocument>,
  section: Draft<RouteSection>,
) {
  const offsets = sectionOffsets(document.segments, section);
  if (!offsets) return;
  for (const variant of document.variants ?? []) {
    if (variant.id === document.activeVariantId) continue;
    const existing = variant.sections?.find(({ id }) => id === section.id);
    const anchors = variantAnchorsAtOffsets(document, variant, offsets, [section.start, section.end]);
    if (!existing || !anchors) continue;
    Object.assign(existing, castDraft({ ...section, start: anchors[0], end: anchors[1] }));
    if (section.variantScope === undefined) delete existing.variantScope;
  }
}

function sectionOffsets(
  segments: readonly RouteSegment[],
  section: Pick<RouteSection, "start" | "end">,
): readonly [number, number] | undefined {
  const lengths = segments.map(({ geometry }) => lineDistanceMeters(geometry));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  if (total === 0) return undefined;
  const offset = (anchor: RouteAnchor) => {
    const index = segments.findIndex(({ id }) => id === anchor.segmentId);
    if (index === -1) return undefined;
    const before = lengths.slice(0, index).reduce((sum, length) => sum + length, 0);
    return (before + (lengths[index] ?? 0) * anchor.offset) / total;
  };
  const start = offset(section.start);
  const end = offset(section.end);
  return start === undefined || end === undefined ? undefined : [start, end];
}

function variantAnchorsAtOffsets(
  document: Draft<RouteDocument>,
  variant: NonNullable<Draft<RouteDocument>["variants"]>[number],
  offsets: readonly [number, number],
  sourceAnchors: readonly [RouteAnchor, RouteAnchor],
): readonly [RouteAnchor, RouteAnchor] | undefined {
  const network = document.variantNetwork;
  if (!network || !variant.traversal) return undefined;
  const entries = variant.traversal.flatMap(({ segmentId, direction }) => {
    const segment = network.segments.find(({ id }) => id === segmentId);
    return segment ? [{ segmentId, direction, length: lineDistanceMeters(segment.geometry) }] : [];
  });
  const total = entries.reduce((sum, { length }) => sum + length, 0);
  if (total === 0) return undefined;
  const anchor = (offset: number): RouteAnchor | undefined => {
    const target = total * Math.max(0, Math.min(1, offset));
    let travelled = 0;
    for (const [index, entry] of entries.entries()) {
      if (travelled + entry.length >= target || index === entries.length - 1) {
        return {
          segmentId: entry.segmentId,
          offset: entry.length === 0 ? 0 : (target - travelled) / entry.length,
        };
      }
      travelled += entry.length;
    }
    return undefined;
  };
  const start = variantAnchorOnSharedGeometry(document, variant, sourceAnchors[0]) ?? anchor(offsets[0]);
  const end = variantAnchorOnSharedGeometry(document, variant, sourceAnchors[1]) ?? anchor(offsets[1]);
  if (!start || !end) return undefined;
  return normalizeVariantAnchorOrder(variant, start, end);
}

function variantAnchorOnSharedGeometry(
  document: Draft<RouteDocument>,
  variant: NonNullable<Draft<RouteDocument>["variants"]>[number],
  sourceAnchor: RouteAnchor,
): RouteAnchor | undefined {
  const network = document.variantNetwork;
  const sourceSegment = document.segments.find(({ id }) => id === sourceAnchor.segmentId);
  const sourceCoordinate = sourceSegment
    ? lineCoordinateAt(sourceSegment.geometry, sourceAnchor.offset)
    : undefined;
  if (!network || !sourceCoordinate) return undefined;
  let nearest: { anchor: RouteAnchor; distanceMeters: number } | undefined;
  for (const { segmentId, direction } of variant.traversal ?? []) {
    const segment = network.segments.find(({ id }) => id === segmentId);
    if (!segment) continue;
    const canonicalOffset = nearestLineOffset(segment.geometry, sourceCoordinate);
    const projected = lineCoordinateAt(segment.geometry, canonicalOffset);
    if (!projected) continue;
    const distanceMeters = coordinateDistanceMeters(sourceCoordinate, projected);
    if (!nearest || distanceMeters < nearest.distanceMeters) {
      nearest = {
        anchor: {
          segmentId,
          offset: direction === "forward" ? canonicalOffset : 1 - canonicalOffset,
        },
        distanceMeters,
      };
    }
  }
  return nearest && nearest.distanceMeters <= SHARED_GEOMETRY_TOLERANCE_METERS
    ? nearest.anchor
    : undefined;
}

function normalizeVariantAnchorOrder(
  variant: NonNullable<Draft<RouteDocument>["variants"]>[number],
  start: RouteAnchor,
  end: RouteAnchor,
): readonly [RouteAnchor, RouteAnchor] {
  const traversal = variant.traversal ?? [];
  const startIndex = traversal.findIndex(({ segmentId }) => segmentId === start.segmentId);
  const endIndex = traversal.findIndex(({ segmentId }) => segmentId === end.segmentId);
  const reversed = startIndex > endIndex
    || (startIndex === endIndex && start.offset > end.offset);
  return reversed ? [end, start] : [start, end];
}

function removeSegments(
  document: Draft<RouteDocument>,
  segmentIds: ReadonlySet<string>,
) {
  document.segments = document.segments.filter(({ id }) => !segmentIds.has(id));
  document.sections = document.sections.filter(({ start, end }) => (
    !segmentIds.has(start.segmentId) && !segmentIds.has(end.segmentId)
  ));
  document.markers = document.markers.filter(({ anchor }) => !segmentIds.has(anchor.segmentId));
}

function ensureGeometryEditable(document: Draft<RouteDocument>) {
  if (document.geometryLocked) {
    throw new RouteEditorError(
      "geometry_locked",
      "Route geometry is locked.",
    );
  }
}

function assertNever(value: never): never {
  throw new Error(`Unhandled command: ${JSON.stringify(value)}`);
}
