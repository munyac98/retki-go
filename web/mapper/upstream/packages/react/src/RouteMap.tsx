import type { Coordinate, RouteDocument } from "@the-mapper/engine";
import type {
  RendererScreenPoint,
  RouteAlternativeOverlay,
  RouteRenderer,
  RouteRendererTarget,
} from "@the-mapper/renderer";
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

export type RouteMapHandle = Readonly<{
  fitToRoute(): void;
  focus(coordinate: Coordinate): void;
}>;

export type RouteMapProps = Readonly<{
  document: RouteDocument;
  renderer: RouteRenderer;
  ref?: Ref<RouteMapHandle>;
  className?: string;
  focusCoordinate?: Coordinate;
  routeAlternatives?: readonly RouteAlternativeOverlay[];
  waypointsVisible?: boolean;
  onMapClick(coordinate: Coordinate): void;
  onRendererError?(error: Error): void;
  onTargetActivate(
    target: RouteRendererTarget,
    coordinate: Coordinate,
    screenPoint: RendererScreenPoint,
    trigger: "primary" | "context",
  ): void;
  onSegmentMove(segmentId: string, coordinate: Coordinate): void;
  onWaypointMove(waypointId: string, coordinate: Coordinate): void;
  onMarkerMove(markerId: string, coordinate: Coordinate): void;
  onSectionBoundaryMove(
    sectionId: string,
    boundary: "start" | "end",
    coordinate: Coordinate,
  ): void;
}>;

export function RouteMap({
  document,
  renderer,
  ref,
  className,
  focusCoordinate,
  routeAlternatives = [],
  waypointsVisible = true,
  onMapClick,
  onRendererError,
  onSegmentMove,
  onTargetActivate,
  onWaypointMove,
  onMarkerMove,
  onSectionBoundaryMove,
}: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<ReturnType<RouteRenderer["mount"]>>(null);
  const callbacks = useRef({
    onMapClick,
    onRendererError,
    onSegmentMove,
    onMarkerMove,
    onSectionBoundaryMove,
    onTargetActivate,
    onWaypointMove,
  });

  callbacks.current = {
    onMapClick,
    onRendererError,
    onSegmentMove,
    onMarkerMove,
    onSectionBoundaryMove,
    onTargetActivate,
    onWaypointMove,
  };

  useImperativeHandle(ref, () => ({
    fitToRoute: () => sessionRef.current?.fitToRoute(),
    focus: (coordinate) => sessionRef.current?.focus(coordinate),
  }), []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let session: ReturnType<RouteRenderer["mount"]>;
    try {
      session = renderer.mount(container, document);
    } catch (error) {
      callbacks.current.onRendererError?.(
        error instanceof Error ? error : new Error(String(error)),
      );
      return;
    }
    sessionRef.current = session;
    session.setRouteAlternatives?.(routeAlternatives);
    session.setWaypointVisibility?.(waypointsVisible);
    const unsubscribe = session.subscribe((event) => {
      if (event.type === "map.click") {
        callbacks.current.onMapClick(event.coordinate);
      } else if (event.type === "renderer.error") {
        callbacks.current.onRendererError?.(event.error);
      } else if (event.type === "target.activate") {
        callbacks.current.onTargetActivate(
          event.target,
          event.coordinate,
          event.screenPoint,
          event.trigger,
        );
      } else if (event.type === "segment.move") {
        callbacks.current.onSegmentMove(event.segmentId, event.coordinate);
      } else if (event.type === "waypoint.move") {
        callbacks.current.onWaypointMove(event.waypointId, event.coordinate);
      } else if (event.type === "marker.move") {
        callbacks.current.onMarkerMove(event.markerId, event.coordinate);
      } else if (event.type === "section.boundary.move") {
        callbacks.current.onSectionBoundaryMove(
          event.sectionId,
          event.boundary,
          event.coordinate,
        );
      }
    });

    return () => {
      unsubscribe();
      session.destroy();
      sessionRef.current = null;
    };
  }, [renderer]);

  useEffect(() => {
    sessionRef.current?.setRouteAlternatives?.(routeAlternatives);
  }, [routeAlternatives]);

  useEffect(() => {
    sessionRef.current?.setWaypointVisibility?.(waypointsVisible);
  }, [waypointsVisible]);

  useEffect(() => {
    sessionRef.current?.setDocument(document);
  }, [document]);

  useEffect(() => {
    if (focusCoordinate) sessionRef.current?.focus(focusCoordinate);
  }, [focusCoordinate]);

  return <div aria-label="Route map" className={className} ref={containerRef} role="region" />;
}
