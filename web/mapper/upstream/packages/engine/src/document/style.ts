import type { RouteExternalReference } from "./external-reference.js";

export type RouteAnchor = Readonly<{
  segmentId: string;
  offset: number;
}>;

export type RouteLineStyle = Readonly<{
  color?: string;
  animation?: RouteLineAnimation;
  dash?: readonly number[];
  direction?: RouteDirectionStyle;
  gradient?: readonly RouteGradientStop[];
  gradientAnimation?: RouteGradientAnimation;
  gradientRepeat?: number;
  opacity?: number;
  pattern?: RouteLinePattern;
  width?: number;
}>;

export type RouteLineAnimation = Readonly<{
  enabled?: boolean;
  durationMs?: number;
  type?: "pulse" | "flow";
}>;

export type RouteLinePattern = Readonly<{
  id: string;
}>;

export type RouteGradientAnimation = Readonly<{
  enabled?: boolean;
  durationMs?: number;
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

export type RouteGradientStop = Readonly<{
  offset: number;
  color: string;
}>;

export function evenlySpacedGradient(colors: readonly string[]): RouteGradientStop[] {
  if (colors.length < 2) return [];
  return colors.map((color, index) => ({
    offset: index / (colors.length - 1),
    color,
  }));
}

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
