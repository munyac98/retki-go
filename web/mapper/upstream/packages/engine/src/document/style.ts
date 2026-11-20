import type { RouteExternalReference } from "./external-reference.js";

export const DEFAULT_ROUTE_COLOR = "#416c86";

export type RouteAnchor = Readonly<{
  segmentId: string;
  offset: number;
}>;

export type RouteLineStyle = Readonly<{
  color?: string;
  casingColor?: string;
  /** End colour of an optional start-to-finish gradient; `color` is the start. */
  gradientColor?: string;
  /** Two to eight colours for multi-colour routes, from start to finish (or left to right for a ribbon). */
  gradientColors?: readonly string[];
  /** How `gradientColors` are drawn: a smooth blend, solid bands along the route, or stripes across it. */
  gradientMode?: "blend" | "bands" | "ribbon";
  /** Colour the line by height (using `gradientColors`, low to high). "grade" is a retired steepness mode, now drawn as elevation. */
  colorBy?: "elevation" | "grade";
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
