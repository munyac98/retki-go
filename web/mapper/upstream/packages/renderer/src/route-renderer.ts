import type {
  Coordinate,
  LineStringGeometry,
  RouteDocument,
  RouteLineStyle,
} from "@the-mapper/engine";

export type RendererScreenPoint = Readonly<{ x: number; y: number }>;

export type RouteRendererTarget =
  | Readonly<{ kind: "map" }>
  | Readonly<{ kind: "segment"; segmentId: string }>
  | Readonly<{ kind: "waypoint"; waypointId: string }>
  | Readonly<{ kind: "marker"; markerId: string }>
  | Readonly<{ kind: "section"; sectionId: string }>
  | Readonly<{ kind: "alternative"; alternativeId: string }>;

export type RouteAlternativeOverlay = Readonly<{
  id: string;
  geometry: LineStringGeometry;
  interactive?: boolean;
  placement?: "below-route" | "above-route";
  label?: string;
  color?: string;
  opacity?: number;
  width?: number;
  decoration?: "dashed" | "dotted";
  decorationColor?: string;
  style?: RouteLineStyle;
}>;

export type RouteRendererEvent =
  | Readonly<{
    type: "renderer.error";
    error: Error;
  }>
  | Readonly<{
    type: "map.click";
    coordinate: Coordinate;
  }>
  | Readonly<{
    type: "waypoint.move";
    waypointId: string;
    coordinate: Coordinate;
  }>
  | Readonly<{
    type: "target.activate";
    target: RouteRendererTarget;
    coordinate: Coordinate;
    screenPoint: RendererScreenPoint;
    trigger: "primary" | "context";
  }>
  | Readonly<{
    type: "segment.move";
    segmentId: string;
    coordinate: Coordinate;
  }>
  | Readonly<{
    type: "marker.move";
    markerId: string;
    coordinate: Coordinate;
  }>
  | Readonly<{
    type: "section.boundary.move";
    sectionId: string;
    boundary: "start" | "end";
    coordinate: Coordinate;
  }>;

export type RouteRendererListener = (event: RouteRendererEvent) => void;

export interface RouteRendererSession {
  setDocument(document: RouteDocument): void;
  setRouteAlternatives?(alternatives: readonly RouteAlternativeOverlay[]): void;
  setWaypointVisibility?(visible: boolean): void;
  /** Animates by default; pass animate: false for initial framing and layout corrections. */
  fitToRoute(options?: Readonly<{ animate?: boolean }>): void;
  focus(coordinate: Coordinate): void;
  subscribe(listener: RouteRendererListener): () => void;
  destroy(): void;
}

export interface RouteRenderer {
  readonly id: string;
  mount(container: HTMLElement, document: RouteDocument): RouteRendererSession;
}
