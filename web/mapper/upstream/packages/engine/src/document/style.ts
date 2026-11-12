import type { RouteExternalReference } from "./external-reference.js";

export type RouteAnchor = Readonly<{
  segmentId: string;
  offset: number;
}>;

export type RouteLineStyle = Readonly<{
  color?: string;
  casingColor?: string;
  /** End colour of an optional start-to-finish gradient; `color` is the start. */
  gradientColor?: string;
  /** Colour the line by steepness instead of `color`/`gradientColor`. */
  colorBy?: "grade";
  dash?: readonly number[];
  direction?: RouteDirectionStyle;
  opacity?: number;
  pattern?: RouteLinePattern;
  width?: number;
}>;



export type RouteLinePattern = Readonly<{
  id: string;
}>;



export type RouteDirectionStyle = Readonly<{
  enabled?: boolean;
  color?: string;
  haloColor?: string;
  haloWidth?: number;
  icon?: string;
  opacity?: number;
  size?: number;
  spacing?: number;
}>;



export type RouteSection = Readonly<{
  id: string;
  start: RouteAnchor;
  end: RouteAnchor;
  annotationTypeId?: string;
  name?: string;
  style?: RouteLineStyle;
  variantScope?: "all";
  externalReferences?: readonly RouteExternalReference[];
  data?: Readonly<Record<string, unknown>>;
}>;
