import type { Draft } from "immer";
import type { RouteDocument } from "../document/route-document.js";
import { RouteEditorError } from "./error.js";

export function applyVariantBranchAssignment(
  document: Draft<RouteDocument>,
  variantId: string,
  branchId: string,
) {
  const variant = findVariant(document, variantId);
  if (variant.branchAssignments?.some((assignment) => assignment.branchId === branchId)) return false;
  const branch = document.variantNetwork?.branches?.find(({ id }) => id === branchId);
  if (!branch) throw branchError(`Branch ${branchId} was not found.`);

  const waypointIds = variant.waypointIds ?? [];
  const traversal = variant.traversal ?? [];
  const startIndex = waypointIds.indexOf(branch.startWaypointId);
  const endIndex = waypointIds.indexOf(branch.endWaypointId);
  if (startIndex === -1 || endIndex <= startIndex || endIndex > traversal.length) {
    throw branchError("This branch does not connect to the selected variant.");
  }

  const replacedTraversal = traversal.slice(startIndex, endIndex);
  const replacedSegmentIds = new Set(replacedTraversal.map(({ segmentId }) => segmentId));
  const replacedSections = (variant.sections ?? []).filter(({ start, end }) => (
    replacedSegmentIds.has(start.segmentId) || replacedSegmentIds.has(end.segmentId)
  ));
  const replacedMarkers = (variant.markers ?? []).filter(({ anchor }) => (
    replacedSegmentIds.has(anchor.segmentId)
  ));
  variant.waypointIds = [
    ...waypointIds.slice(0, startIndex),
    ...branch.waypointIds,
    ...waypointIds.slice(endIndex + 1),
  ];
  variant.traversal = [
    ...traversal.slice(0, startIndex),
    ...branch.traversal,
    ...traversal.slice(endIndex),
  ];
  variant.sections = (variant.sections ?? []).filter((section) => !replacedSections.includes(section));
  variant.markers = (variant.markers ?? []).filter((marker) => !replacedMarkers.includes(marker));
  variant.branchAssignments = [
    ...(variant.branchAssignments ?? []),
    {
      branchId: branch.id,
      replacedWaypointIds: waypointIds.slice(startIndex, endIndex + 1),
      replacedTraversal,
      replacedSections,
      replacedMarkers,
    },
  ];
  return true;
}

export function removeVariantBranchAssignment(
  document: Draft<RouteDocument>,
  variantId: string,
  branchId: string,
) {
  const variant = findVariant(document, variantId);
  const assignments = variant.branchAssignments ?? [];
  const assignmentIndex = assignments.findIndex((assignment) => assignment.branchId === branchId);
  if (assignmentIndex === -1) return false;
  const assignment = assignments[assignmentIndex]!;
  const branch = document.variantNetwork?.branches?.find(({ id }) => id === branchId);
  if (!branch) throw branchError(`Branch ${branchId} was not found.`);

  const waypointIds = variant.waypointIds ?? [];
  const traversal = variant.traversal ?? [];
  const startIndex = waypointIds.indexOf(branch.startWaypointId);
  const endIndex = waypointIds.indexOf(branch.endWaypointId);
  const currentTraversal = traversal.slice(startIndex, endIndex);
  if (
    startIndex === -1
    || endIndex <= startIndex
    || currentTraversal.length !== branch.traversal.length
    || currentTraversal.some(({ segmentId }, index) => segmentId !== branch.traversal[index]?.segmentId)
  ) {
    throw branchError("Remove the newer branch choice first.");
  }

  variant.waypointIds = [
    ...waypointIds.slice(0, startIndex),
    ...assignment.replacedWaypointIds,
    ...waypointIds.slice(endIndex + 1),
  ];
  variant.traversal = [
    ...traversal.slice(0, startIndex),
    ...assignment.replacedTraversal,
    ...traversal.slice(endIndex),
  ];
  variant.sections = [...(variant.sections ?? []), ...assignment.replacedSections];
  variant.markers = [...(variant.markers ?? []), ...assignment.replacedMarkers];
  variant.branchAssignments = assignments.filter((_, index) => index !== assignmentIndex);
  return true;
}

function findVariant(document: Draft<RouteDocument>, variantId: string) {
  const variant = document.variants?.find(({ id }) => id === variantId);
  if (!variant) throw new RouteEditorError("variant_not_found", `Variant ${variantId} was not found.`);
  return variant;
}

function branchError(message: string) {
  return new RouteEditorError("invalid_variant_branch", message);
}
