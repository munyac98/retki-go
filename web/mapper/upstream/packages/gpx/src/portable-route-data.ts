import type {
  RouteAnnotationType,
  RouteDocument,
  RouteLineStyle,
} from "@the-mapper/engine";
import { routeAnchorOffset } from "@the-mapper/engine";

export type PortableRouteSection = Readonly<{
  id: string;
  startOffset: number;
  endOffset: number;
  annotationTypeId?: string;
  name?: string;
  style?: RouteLineStyle;
  data?: Readonly<Record<string, unknown>>;
}>;

export type PortableRouteMarker = Readonly<{
  id: string;
  offset: number;
  kind?: string;
  annotationTypeId?: string;
  label?: string;
  data?: Readonly<Record<string, unknown>>;
}>;

export type PortableRouteData = Readonly<{
  version: 1;
  closed: boolean;
  style: RouteLineStyle;
  annotationTypes: readonly RouteAnnotationType[];
  sections: readonly PortableRouteSection[];
  markers: readonly PortableRouteMarker[];
}>;

export function portableRouteData(document: RouteDocument): PortableRouteData {
  return {
    version: 1,
    closed: document.closed,
    style: document.style,
    annotationTypes: document.annotationTypes,
    sections: document.sections.flatMap((section) => {
      const startOffset = routeAnchorOffset(document, section.start);
      const endOffset = routeAnchorOffset(document, section.end);
      return startOffset === undefined || endOffset === undefined ? [] : [{
        id: section.id,
        startOffset,
        endOffset,
        ...(section.annotationTypeId ? { annotationTypeId: section.annotationTypeId } : {}),
        ...(section.name ? { name: section.name } : {}),
        ...(section.style ? { style: section.style } : {}),
        ...(section.data ? { data: section.data } : {}),
      }];
    }),
    markers: document.markers.flatMap((marker) => {
      const offset = routeAnchorOffset(document, marker.anchor);
      return offset === undefined ? [] : [{
        id: marker.id,
        offset,
        ...(marker.kind ? { kind: marker.kind } : {}),
        ...(marker.annotationTypeId ? { annotationTypeId: marker.annotationTypeId } : {}),
        ...(marker.label ? { label: marker.label } : {}),
        ...(marker.data ? { data: marker.data } : {}),
      }];
    }),
  };
}

export function parsePortableRouteData(value: unknown): PortableRouteData | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const parsed: unknown = JSON.parse(value);
    return isPortableRouteData(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function isPortableRouteData(value: unknown): value is PortableRouteData {
  if (!isRecord(value)) return false;
  return value.version === 1
    && typeof value.closed === "boolean"
    && isRouteStyle(value.style)
    && Array.isArray(value.annotationTypes)
    && value.annotationTypes.every(isAnnotationType)
    && Array.isArray(value.sections)
    && value.sections.every(isSection)
    && Array.isArray(value.markers)
    && value.markers.every(isMarker);
}

function isAnnotationType(value: unknown): value is RouteAnnotationType {
  return isRecord(value)
    && typeof value.id === "string"
    && typeof value.label === "string"
    && typeof value.color === "string"
    && optionalString(value.icon);
}

function isSection(value: unknown): value is PortableRouteSection {
  return isRecord(value)
    && typeof value.id === "string"
    && isOffset(value.startOffset)
    && isOffset(value.endOffset)
    && optionalString(value.annotationTypeId)
    && optionalString(value.name)
    && (value.style === undefined || isRouteStyle(value.style))
    && (value.data === undefined || isRecord(value.data));
}

function isMarker(value: unknown): value is PortableRouteMarker {
  return isRecord(value)
    && typeof value.id === "string"
    && isOffset(value.offset)
    && optionalString(value.kind)
    && optionalString(value.annotationTypeId)
    && optionalString(value.label)
    && (value.data === undefined || isRecord(value.data));
}

function isRouteStyle(value: unknown): value is RouteLineStyle {
  if (!isRecord(value)) return false;
  return optionalString(value.color)
    && optionalString(value.casingColor)
    && (value.animation === undefined
      || isRecord(value.animation)
      && (value.animation.enabled === undefined || typeof value.animation.enabled === "boolean")
      && optionalNumber(value.animation.durationMs))
    && (value.direction === undefined || isDirectionStyle(value.direction))
    && optionalNumber(value.opacity)
    && optionalNumber(value.width)
    && optionalNumber(value.gradientRepeat)
    && (value.gradientAnimation === undefined
      || isRecord(value.gradientAnimation)
      && (value.gradientAnimation.enabled === undefined
        || typeof value.gradientAnimation.enabled === "boolean")
      && optionalNumber(value.gradientAnimation.durationMs))
    && (value.dash === undefined
      || Array.isArray(value.dash) && value.dash.every(isFiniteNumber))
    && (value.gradient === undefined
      || Array.isArray(value.gradient) && value.gradient.every((stop) =>
        isRecord(stop) && isOffset(stop.offset) && typeof stop.color === "string"));
}

function isDirectionStyle(value: unknown) {
  return isRecord(value)
    && (value.enabled === undefined || typeof value.enabled === "boolean")
    && optionalString(value.color)
    && optionalString(value.haloColor)
    && optionalNumber(value.haloWidth)
    && optionalString(value.icon);
}

function isOffset(value: unknown): value is number {
  return isFiniteNumber(value) && value >= 0 && value <= 1;
}

function optionalString(value: unknown): value is string | undefined {
  return value === undefined || typeof value === "string";
}

function optionalNumber(value: unknown): value is number | undefined {
  return value === undefined || isFiniteNumber(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
