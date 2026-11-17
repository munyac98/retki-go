import type { RouteMarkerPresentation } from "../document/annotations.js";
import type { RouteExternalReference } from "../document/external-reference.js";
import type { RouteMapLabels } from "../document/route-document.js";
import type { RouteAnchor, RouteLineStyle } from "../document/style.js";
import type { RouteSegment, WaypointData } from "../document/geometry.js";
import type { Coordinate } from "../geo/coordinate.js";
import type { RouteVariantPath } from "../document/variant.js";
import type { RouteLeg } from "../routing/provider.js";
import type { JsonObject } from "../extensions/extension-data.js";

export type RouteEditorCommand =
  | Readonly<{
    type: "route.rename";
    name: string;
  }>
  | Readonly<{
    type: "route.style.update";
    style: RouteLineStyle;
  }>
  | Readonly<{
    type: "route.labels.update";
    labels: RouteMapLabels;
  }>
  | Readonly<{
    type: "route.extension.set";
    pluginId: string;
    value: JsonObject | null;
  }>
  | Readonly<{
    type: "route.reverse";
  }>
  | Readonly<{
    type: "route.closeLoop";
    returnLeg?: RouteLeg;
  }>
  | Readonly<{
    type: "route.openLoop";
  }>
  | Readonly<{
    type: "route.clear";
  }>
  | Readonly<{
    type: "route.geometryLock";
    locked: boolean;
  }>
  | Readonly<{
    type: "variant.add";
    path?: RouteVariantPath;
    name: string;
    color?: string;
  }>
  | Readonly<{
    type: "variant.update";
    variantId: string;
    name?: string;
    color?: string | null;
    style?: RouteLineStyle;
  }>
  | Readonly<{
    type: "variant.select";
    variantId: string;
  }>
  | Readonly<{
    type: "variant.remove";
    variantId: string;
  }>
  | Readonly<{
    type: "variant.branch.add";
    sourceVariantId: string;
    name: string;
    color?: string;
    startWaypointId: string;
    endWaypointId: string;
    via: readonly Coordinate[];
    legs: readonly RouteLeg[];
    providerId: string;
    profileId?: string;
  }>
  | Readonly<{
    type: "variant.branch.assign";
    variantId: string;
    branchId: string;
  }>
  | Readonly<{
    type: "variant.branch.unassign";
    variantId: string;
    branchId: string;
  }>
  | Readonly<{
    type: "waypoint.add";
    coordinate: Coordinate;
    name?: string;
    data?: WaypointData;
  }>
  | Readonly<{
    type: "waypoint.insert";
    segmentId: string;
    coordinate: Coordinate;
    name?: string;
    data?: WaypointData;
  }>
  | Readonly<{
    type: "waypoint.move";
    waypointId: string;
    coordinate: Coordinate;
  }>
  | Readonly<{
    type: "waypoint.remove";
    waypointId: string;
  }>
  | Readonly<{
    type: "waypoint.reorder";
    waypointId: string;
    toIndex: number;
  }>
  | Readonly<{
    type: "annotationType.add";
    label: string;
    color: string;
    icon?: string;
    markerPresentation?: RouteMarkerPresentation;
  }>
  | Readonly<{
    type: "annotationType.update";
    annotationTypeId: string;
    label?: string;
    color?: string;
    icon?: string | null;
    markerPresentation?: RouteMarkerPresentation | null;
  }>
  | Readonly<{
    type: "annotationType.remove";
    annotationTypeId: string;
  }>
  | Readonly<{
    type: "marker.add";
    anchor: RouteAnchor;
    kind?: string;
    variantScope?: "all";
    annotationTypeId?: string;
    label?: string;
    presentation?: RouteMarkerPresentation;
  }>
  | Readonly<{
    type: "marker.update";
    markerId: string;
    anchor?: RouteAnchor;
    kind?: string | null;
    annotationTypeId?: string | null;
    label?: string | null;
    presentation?: RouteMarkerPresentation | null;
    data?: JsonObject | null;
  }>
  | Readonly<{
    type: "marker.variants.set";
    markerId: string;
    variantIds: readonly string[];
  }>
  | Readonly<{
    type: "marker.remove";
    markerId: string;
  }>
  | Readonly<{
    type: "section.add";
    segmentId: string;
    annotationTypeId?: string;
    name?: string;
    style?: RouteLineStyle;
    variantScope?: "all";
  }>
  | Readonly<{
    type: "section.addRange";
    start: RouteAnchor;
    end: RouteAnchor;
    annotationTypeId?: string;
    name?: string;
    style?: RouteLineStyle;
    variantScope?: "all";
  }>
  | Readonly<{
    type: "section.update";
    sectionId: string;
    applyTo?: "active" | "linked";
    start?: RouteAnchor;
    end?: RouteAnchor;
    annotationTypeId?: string | null;
    name?: string | null;
    style?: RouteLineStyle;
    externalReferences?: readonly RouteExternalReference[] | null;
  }>
  | Readonly<{
    type: "section.variants.set";
    sectionId: string;
    variantIds: readonly string[];
  }>
  | Readonly<{
    type: "section.remove";
    sectionId: string;
  }>
  | Readonly<{
    type: "segments.replace";
    segments: readonly RouteSegment[];
  }>;
