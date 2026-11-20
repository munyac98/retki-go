import type { RouteSegment, Waypoint } from "./geometry.js";
import type { RouteAnnotationType, RouteMarker } from "./annotations.js";
import { DEFAULT_ROUTE_COLOR, type RouteLineStyle, type RouteSection } from "./style.js";
import type { RouteVariant, RouteVariantNetwork } from "./variant.js";
import type { RouteExtensionState } from "../extensions/extension-data.js";

export type RouteDocument = Readonly<{
  schemaVersion: 1;
  id: string;
  name: string;
  closed: boolean;
  geometryLocked: boolean;
  waypoints: readonly Waypoint[];
  segments: readonly RouteSegment[];
  sections: readonly RouteSection[];
  annotationTypes: readonly RouteAnnotationType[];
  markers: readonly RouteMarker[];
  variants?: readonly RouteVariant[];
  variantNetwork?: RouteVariantNetwork;
  activeVariantId?: string;
  extensions?: RouteExtensionState;
  style: RouteLineStyle;
  labels?: RouteMapLabels;
  createdAt: string;
  updatedAt: string;
}>;

export type RouteMapLabels = Readonly<{
  routeName?: boolean;
  sectionNames?: boolean;
}>;

export type CreateRouteDocumentOptions = Readonly<{
  id: string;
  name?: string;
  now?: Date;
}>;

export function createRouteDocument({
  id,
  name = "Untitled route",
  now = new Date(),
}: CreateRouteDocumentOptions): RouteDocument {
  const timestamp = now.toISOString();
  return {
    schemaVersion: 1,
    id,
    name,
    closed: false,
    geometryLocked: false,
    waypoints: [],
    segments: [],
    sections: [],
    annotationTypes: [],
    markers: [],
    variants: [],
    style: { color: DEFAULT_ROUTE_COLOR },
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}
