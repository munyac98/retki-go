import type { RouteAnchor } from "./style.js";

export type RouteAnnotationType = Readonly<{
  id: string;
  label: string;
  color: string;
  icon?: string;
  markerPresentation?: RouteMarkerPresentation;
}>;

export type RouteMarkerPresentation = Readonly<{
  assetId?: string;
  glyph?: string;
  color?: string;
  size?: number;
  opacity?: number;
  rotation?: number;
  anchor?: "center" | "bottom";
  allowOverlap?: boolean;
  offset?: readonly [number, number];
  label?: RouteMarkerLabelPresentation;
}>;

export type RouteMarkerLabelPresentation = Readonly<{
  visible?: boolean;
  color?: string;
  size?: number;
  haloColor?: string;
  haloWidth?: number;
  offset?: readonly [number, number];
}>;

export type RouteMarker = Readonly<{
  id: string;
  anchor: RouteAnchor;
  kind?: string;
  variantScope?: "all";
  variantIds?: readonly string[];
  annotationTypeId?: string;
  label?: string;
  presentation?: RouteMarkerPresentation;
  data?: Readonly<Record<string, unknown>>;
}>;
