import {installRouteLayers} from './route-layers';
import {builtInLinePatterns,linePatternId,directionIconId} from './route-images';
import {pointToSegmentDistance} from './renderer-math';
import {
  ALTERNATIVE_SOURCE_ID,
  ALTERNATIVE_LABEL_LAYER_ID,
  ALTERNATIVE_HIT_LAYER_ID,
  ROUTE_SOURCE_ID,
  ROUTE_SHADOW_LAYER_ID,
  ROUTE_CASING_LAYER_ID,
  ROUTE_LAYER_ID,
  ROUTE_PATTERN_LAYER_ID,
  ROUTE_ARROW_LAYER_ID,
  ROUTE_ARROW_IMAGE_PREFIX,
  LINE_PATTERN_IMAGE_PREFIX,
  ROUTE_DRAG_SOURCE_ID,
  ROUTE_HIT_SOURCE_ID,
  SECTION_SOURCE_ID,
  SECTION_LAYER_ID,
  SECTION_BOUNDARY_SOURCE_ID,
  SECTION_BOUNDARY_LAYER_ID,
  MARKER_SOURCE_ID,
  MARKER_LAYER_ID,
  MARKER_ASSET_LAYER_ID,
  MARKER_OVERLAP_ASSET_LAYER_ID,
  MARKER_IMAGE_PREFIX,
  WAYPOINT_SOURCE_ID,
  WAYPOINT_HIT_LAYER_ID,
  WAYPOINT_SHADOW_LAYER_ID,
  WAYPOINT_LAYER_ID,
  WAYPOINT_LABEL_LAYER_ID
} from './layer-ids';
import {
  allCoordinates,
  routeGeoJson,
  activeRouteName,
  alternativeGeoJson,
  lineDragGeoJson,
  emptyLineGeoJson,
  segmentGeoJson,
  waypointGeoJson,
  routedWaypointCoordinates,
  toLngLat,
  type WaypointRequests
} from './route-geo-json';
import { type Coordinate, type RouteDocument } from "@the-mapper/engine";
import type {
  MarkerAssetRegistry,
  RouteMarkerKindRegistry,
  RendererImageAsset,
  RendererImageRegistry,
  RendererImageRegistryChange,
  RouteAlternativeOverlay,
  RouteRendererTarget,
  RouteRenderer,
  RouteRendererListener,
  RouteRendererSession,
} from "@the-mapper/renderer";
import {
  type GeoJSONSource,
  type LngLatBounds,
  type Map,
  type MapOptions,
  type NavigationControl,
  type StyleSpecification,
} from "maplibre-gl";
import { lineProgressRanges, toMapGlLineGradient, type LineProgressRange } from "./route-line-style.js";
import {
  markerGeoJson,
  sectionBoundaryGeoJson,
  sectionGeoJson,
} from "./annotation-geo-json.js";
import type {
  MapGlContribution,
  MapGlContributionRegistry,
  MapGlContributionSession,
} from "./map-gl-contributions.js";

export type MapGlRendererOptions = Readonly<{
  style?: StyleSpecification | string;
  textFont?: readonly string[];
  center?: Coordinate;
  directionIcons?: readonly MapGlDirectionIcon[];
  linePatterns?: readonly MapGlLinePattern[];
  /** Disable decorative texture tiles while retaining detected surface overlays. */
  decorativePatterns?: boolean;
  assets?: RendererImageRegistry;
  contributions?: MapGlContributionRegistry;
  /** @deprecated Use assets. */
  markerAssets?: MarkerAssetRegistry;
  markerKinds?: RouteMarkerKindRegistry;
  routeAppearance?: MapGlRouteAppearance;
  waypointStyle?: MapGlWaypointStyle;
  zoom?: number;
  /** Space occupied by host UI when framing the route. */
  fitPadding?: () => number | { top: number; right: number; bottom: number; left: number };
}>;

export type MapGlRouteAppearance = Readonly<{
  casingColor?: string;
  casingOpacity?: number;
  casingWidth?: number;
  shadowBlur?: number;
  shadowColor?: string;
  shadowOpacity?: number;
  shadowWidth?: number;
}>;

export type MapGlWaypointStyle = Readonly<{
  startColor?: string;
  finishColor?: string;
  loopColor?: string;
  viaColor?: string;
  strokeColor?: string;
  endpointRadius?: number;
  viaRadius?: number;
  hideViaPoints?: boolean;
}>;

export type MapGlDirectionIcon = Readonly<{
  id: string;
  image: Readonly<{ width: number; height: number; data: Uint8Array | Uint8ClampedArray }>;
  pixelRatio?: number;
  sdf?: boolean;
}>;

export type MapGlLinePattern = Readonly<{
  id: string;
  image: Readonly<{ width: number; height: number; data: Uint8Array | Uint8ClampedArray }>;
  pixelRatio?: number;
}>;

type DraggedAnnotation =
  | Readonly<{ kind: "marker"; markerId: string }>
  | Readonly<{
    kind: "section";
    sectionId: string;
    boundary: "start" | "end";
  }>;

type LineDrag = Readonly<{
  segmentId: string;
  start: Readonly<{ x: number; y: number }>;
  moved: boolean;
}>;

export type MapGlRuntime = Readonly<{
  id: string;
  defaultStyle: StyleSpecification | string;
  defaultTextFont?: readonly string[];
  createMap(options: MapOptions): Map;
  createNavigationControl(): NavigationControl;
  createBounds(coordinate: [number, number]): LngLatBounds;
}>;

export class MapGlRenderer implements RouteRenderer {
  readonly id: string;

  constructor(
    private readonly runtime: MapGlRuntime,
    private readonly options: MapGlRendererOptions = {},
  ) {
    this.id = runtime.id;
  }

  mount(container: HTMLElement, document: RouteDocument): RouteRendererSession {
    return new MapGlRendererSession(container, document, this.runtime, this.options);
  }
}


class MapGlRendererSession implements RouteRendererSession {
  private document: RouteDocument;
  private alternatives: readonly RouteAlternativeOverlay[] = [];
  private readonly listeners = new Set<RouteRendererListener>();
  private readonly map: Map;
  private draggedWaypointId: string | undefined;
  private hoveredWaypointId: string | undefined;
  private draggedAnnotation: DraggedAnnotation | undefined;
  private lineDrag: LineDrag | undefined;
  private suppressClickUntil = 0;
  private readonly pendingMapClicks = new Set<ReturnType<typeof setTimeout>>();
  private waypointDragStart?: {x:number;y:number};
  private waypointDragCoordinate?: Coordinate;
  private waypointDragOffset = {x:0,y:0};
  private readonly waypointRequests: WaypointRequests = new WeakMap();
  private waypointDragMoved = false;
  private gradientAnimationFrame: number | undefined;
  private routeData: ReturnType<typeof routeGeoJson> | undefined;
  private gradientPartsSegments: RouteDocument["segments"] | undefined;
  private gradientPartsEnabled = false;
  private gradientParts: Array<{ id: string; range: LineProgressRange }> = [];
  private alternativeGradientRanges: LineProgressRange[] = [];
  private alternativeAnimationFrame: number | undefined;
  private alternativeAnimationStartedAt = 0;
  private readonly animationEpoch = performance.now();
  private sectionAnimationFrame: number | undefined;
  private sectionAnimationStartedAt = 0;
  private sectionPatternUpdatedAt = 0;
  private alternativeStyleResources: readonly string[] = [];
  private readonly contributionSessions = new globalThis.Map<string, MapGlContributionSession>();
  private waypointsVisible = true;
  private ready = false;
  private renderedDocument: RouteDocument | undefined;
  private interactionsMounted = false;
  private readonly unsubscribeAssets: (() => void) | undefined;
  private readonly unsubscribeMarkerKinds: (() => void) | undefined;
  private readonly unsubscribeContributions: (() => void) | undefined;

  constructor(
    private readonly container: HTMLElement,
    document: RouteDocument,
    private readonly runtime: MapGlRuntime,
    private readonly options: MapGlRendererOptions,
  ) {
    this.document = options.decorativePatterns === false ? withoutDecorativePatterns(document) : document;
    this.unsubscribeAssets = this.imageRegistry()?.subscribe((change) => {
      if (this.ready) this.updateRendererImage(change);
    });
    this.unsubscribeMarkerKinds = options.markerKinds?.subscribe(() => this.render());
    this.unsubscribeContributions = options.contributions?.subscribe((change) => {
      if (!this.ready) return;
      if (change.type === "set") this.mountContribution(change.contribution);
      else this.removeContribution(change.id);
    });
    this.map = runtime.createMap({
      container,
      style: options.style ?? runtime.defaultStyle,
      center: toLngLat(options.center ?? { longitude: -79.8711, latitude: 43.2557 }),
      zoom: options.zoom ?? 12,
    });
    this.map.addControl(runtime.createNavigationControl(), "top-right");
    this.map.on("error", (event) => {
      this.emit({
        type: "renderer.error",
        error: event.error instanceof Error ? event.error : new Error(String(event.error)),
      });
    });
    this.map.on("mousedown", event => {
      this.suppressClickUntil = 0;
      if ((event.originalEvent.detail ?? 0) > 1) this.cancelPendingMapClicks();
    });
    this.map.on("touchstart", () => { this.suppressClickUntil = 0; });
    const cancelPendingClicks = () => this.cancelPendingMapClicks();
    this.map.on("dblclick", cancelPendingClicks);
    this.map.on("movestart", cancelPendingClicks);
    this.map.on("click", (event) => {
      const element = event.originalEvent.target;
      if (element instanceof Element && element.closest(".mapboxgl-ctrl, .maplibregl-ctrl, button, a, input, select, textarea")) return;
      if (Date.now() < this.suppressClickUntil) return;
      if ((event.originalEvent.detail ?? 0) > 1) { this.cancelPendingMapClicks(); return; }
      const target = this.targetAt(event.point);
      const coordinate = this.targetCoordinate(target, { longitude: event.lngLat.lng, latitude: event.lngLat.lat });
      const screenPoint = { x: event.point.x, y: event.point.y };
      // Native double-click zoom also emits two clicks. Keep all primary
      // actions in order so a quick shaping point then rejoin still works.
      this.queuePrimaryClick(() => {
        if (target.kind === "map") this.emit({ type: "map.click", coordinate });
        else this.emit({ type: "target.activate", target, coordinate, screenPoint, trigger: "primary" });
      });
    });
    this.map.on("contextmenu", (event) => {
      this.cancelPendingMapClicks();
      event.originalEvent.preventDefault();
      const target = this.targetAt(event.point);
      this.emit({
        type: "target.activate",
        target,
        coordinate: this.targetCoordinate(target, {longitude:event.lngLat.lng,latitude:event.lngLat.lat}),
        screenPoint: { x: event.point.x, y: event.point.y },
        trigger: "context",
      });
    });
    this.map.on("styledataloading", () => { this.ready = false; });
    this.map.on("style.load", () => {
      this.ready = true;
      this.renderedDocument = undefined;
      this.gradientParts = [];
      this.gradientPartsSegments = undefined;
      for (const asset of this.imageRegistry()?.values() ?? []) this.setRendererImage(asset);
      this.addRouteLayers();
      this.setWaypointVisibility(this.waypointsVisible);
      // Animated paint updates can keep Mapbox from ever becoming idle/loaded.
      // Interactions and contributions need a ready style, not a finished frame.
      if (!this.interactionsMounted) {
        this.interactionsMounted = true;
        this.addWaypointDragging();
        this.addAnnotationDragging();
        this.addLineDragging();
        for (const contribution of this.options.contributions?.values() ?? []) {
          this.mountContribution(contribution);
        }
      }
      this.render();
    });
  }

  setDocument(document: RouteDocument): void {
    if (document.segments !== this.document.segments || document.waypoints !== this.document.waypoints) {
      this.lineDrag = undefined;
      this.map.dragPan.enable();
      if (this.ready) source(this.map, ROUTE_DRAG_SOURCE_ID).setData(emptyLineGeoJson());
    }
    this.document = this.options.decorativePatterns === false ? withoutDecorativePatterns(document) : document;
    this.render();
    for (const session of this.contributionSessions.values()) session.setDocument?.(document);
  }

  setRouteAlternatives(alternatives: readonly RouteAlternativeOverlay[]): void {
    this.alternatives = this.options.decorativePatterns === false
      ? alternatives.map(alternative => alternative.style?.pattern
        ? { ...alternative, style: { ...alternative.style, pattern: undefined } }
        : alternative)
      : alternatives;
    if (!this.ready) return;
    source(this.map, ALTERNATIVE_SOURCE_ID).setData(alternativeGeoJson(this.alternatives));
    this.renderAlternativeStyles();
    for (const session of this.contributionSessions.values()) {
      session.setRouteAlternatives?.(alternatives);
    }
  }

  setWaypointVisibility(visible: boolean): void {
    this.waypointsVisible = visible;
    if (!this.ready) return;
    const visibility = visible ? "visible" : "none";
    this.map.setLayoutProperty(WAYPOINT_LAYER_ID, "visibility", visibility);
    this.map.setLayoutProperty(WAYPOINT_HIT_LAYER_ID, "visibility", visibility);
    this.map.setLayoutProperty(WAYPOINT_SHADOW_LAYER_ID, "visibility", visibility);
    this.map.setLayoutProperty(WAYPOINT_LABEL_LAYER_ID, "visibility", visibility);
  }

  fitToRoute(): void {
    const coordinates = allCoordinates(this.document);
    const first = coordinates[0];
    if (!first) return;

    const bounds = this.runtime.createBounds(toLngLat(first));
    for (const coordinate of coordinates.slice(1)) {
      bounds.extend(toLngLat(coordinate));
    }
    this.map.fitBounds(bounds, { maxZoom: 15, padding: this.options.fitPadding?.() ?? 48 });
  }

  focus(coordinate: Coordinate): void {
    this.map.flyTo({
      center: toLngLat(coordinate),
      zoom: Math.max(this.map.getZoom(), 15),
    });
  }

  subscribe(listener: RouteRendererListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private queuePrimaryClick(action: () => void): void {
    const timer = setTimeout(() => { this.pendingMapClicks.delete(timer); action(); }, 500);
    this.pendingMapClicks.add(timer);
  }

  private cancelPendingMapClicks(): void {
    for (const timer of this.pendingMapClicks) clearTimeout(timer);
    this.pendingMapClicks.clear();
  }

  destroy(): void {
    this.cancelPendingMapClicks();
    if (this.gradientAnimationFrame !== undefined) {
      cancelAnimationFrame(this.gradientAnimationFrame);
    }
    if (this.alternativeAnimationFrame !== undefined) {
      cancelAnimationFrame(this.alternativeAnimationFrame);
    }
    if (this.sectionAnimationFrame !== undefined) {
      cancelAnimationFrame(this.sectionAnimationFrame);
    }
    for (const id of [...this.contributionSessions.keys()].reverse()) this.removeContribution(id);
    this.unsubscribeContributions?.();
    this.listeners.clear();
    this.unsubscribeAssets?.();
    this.unsubscribeMarkerKinds?.();
    try {
      this.map.remove();
    } catch {
      // WebGL failures can leave the map only partially initialized.
    }
  }

  private addRouteLayers():void {
    this.routeData=routeGeoJson(this.document);
    installRouteLayers({
      map:this.map,document:this.document,options:this.options,defaultTextFont:this.runtime.defaultTextFont,
      alternatives:this.alternatives,routeData:this.routeData,waypoints:this.waypointData(),
      assetIds:this.markerAssetIds(),markerKinds:this.markerKinds(),
      getDocument:()=>this.document,isDraggingWaypoint:()=>!!this.draggedWaypointId,
      renderAlternativeStyles:()=>this.renderAlternativeStyles(),bindHoverEvents:!this.interactionsMounted,
    });
  }

  private addWaypointDragging(): void {
    this.map.on("mouseenter", WAYPOINT_HIT_LAYER_ID, (event) => {
      const id = event.features?.[0]?.id;
      if (id !== undefined) this.setHoveredWaypoint(String(id));
      this.map.getCanvas().style.cursor = "grab";
    });
    this.map.on("mouseleave", WAYPOINT_HIT_LAYER_ID, () => {
      this.setHoveredWaypoint(undefined);
      if (!this.draggedWaypointId) this.map.getCanvas().style.cursor = "";
    });
    const start = (event:any) => {
      const touch=event.originalEvent.touches;
      if (this.document.geometryLocked || (touch ? touch.length!==1 : event.originalEvent.button!==0)) return;
      const feature=event.features?.[0];const id=feature?.properties?.waypointId ?? feature?.id;
      if(id===undefined)return;
      event.preventDefault();this.draggedWaypointId=String(id);
      this.waypointDragStart={x:event.point.x,y:event.point.y};this.waypointDragMoved=false;
      this.waypointDragCoordinate=this.targetCoordinate({kind:"waypoint",waypointId:String(id)},{longitude:event.lngLat.lng,latitude:event.lngLat.lat});
      const center=this.map.project(toLngLat(this.waypointDragCoordinate));
      this.waypointDragOffset={x:center.x-event.point.x,y:center.y-event.point.y};
      this.map.dragPan.disable();this.map.getCanvas().style.cursor="grabbing";
    };
    const move = (event:any) => {
      if(!this.draggedWaypointId || !this.waypointDragStart)return;
      this.waypointDragMoved ||= Math.hypot(event.point.x-this.waypointDragStart.x,event.point.y-this.waypointDragStart.y)>=4;
      if(!this.waypointDragMoved)return;
      const position=this.map.unproject([event.point.x+this.waypointDragOffset.x,event.point.y+this.waypointDragOffset.y]);
      this.waypointDragCoordinate={longitude:position.lng,latitude:position.lat};
      source(this.map,WAYPOINT_SOURCE_ID).setData(this.waypointData(this.draggedWaypointId,[position.lng,position.lat]));
    };
    const finish = () => {
      const waypointId=this.draggedWaypointId;const coordinate=this.waypointDragCoordinate;const start=this.waypointDragStart;
      if(!waypointId || !coordinate || !start)return;
      this.draggedWaypointId=undefined;this.waypointDragStart=undefined;
      this.map.dragPan.enable();this.map.getCanvas().style.cursor="grab";
      this.suppressClickUntil=Date.now()+500;
      source(this.map,WAYPOINT_SOURCE_ID).setData(this.waypointData());
      if (this.waypointDragMoved) this.emit({type:"waypoint.move",waypointId,coordinate});
      else this.queuePrimaryClick(() => this.emit({type:"target.activate",target:{kind:"waypoint",waypointId},coordinate,screenPoint:{x:start.x,y:start.y},trigger:"primary"}));
    };
    this.map.on("mousedown",WAYPOINT_HIT_LAYER_ID,start);
    this.map.on("touchstart",WAYPOINT_HIT_LAYER_ID,start);
    this.map.on("mousemove",move);this.map.on("touchmove",move);
    this.map.on("mouseup",finish);this.map.on("touchend",finish);
    this.map.on("touchcancel",()=>{this.draggedWaypointId=undefined;this.waypointDragStart=undefined;this.map.dragPan.enable();source(this.map,WAYPOINT_SOURCE_ID).setData(this.waypointData());});
  }

  private setHoveredWaypoint(id: string | undefined): void {
    if (this.hoveredWaypointId === id) return;
    if (this.hoveredWaypointId) {
      this.map.setFeatureState(
        { source: WAYPOINT_SOURCE_ID, id: this.hoveredWaypointId },
        { hover: false },
      );
    }
    this.hoveredWaypointId = id;
    if (id) this.map.setFeatureState({ source: WAYPOINT_SOURCE_ID, id }, { hover: true });
  }

  private addAnnotationDragging(): void {
    for (const layerId of [
      MARKER_LAYER_ID,
      MARKER_ASSET_LAYER_ID,
      MARKER_OVERLAP_ASSET_LAYER_ID,
      SECTION_BOUNDARY_LAYER_ID,
    ]) {
      this.map.on("mouseenter", layerId, () => {
        this.map.getCanvas().style.cursor = "grab";
      });
      this.map.on("mouseleave", layerId, () => {
        if (!this.draggedAnnotation) this.map.getCanvas().style.cursor = "";
      });
    }
    for (const layerId of [MARKER_LAYER_ID, MARKER_ASSET_LAYER_ID, MARKER_OVERLAP_ASSET_LAYER_ID]) {
      this.map.on("mousedown", layerId, (event) => {
        if (event.originalEvent.button !== 0) return;
        const feature = event.features?.[0];
        const markerId = feature?.properties?.markerId ?? feature?.id;
        if (markerId === undefined) return;
        event.preventDefault();
        this.draggedAnnotation = { kind: "marker", markerId: String(markerId) };
        this.startAnnotationDrag();
      });
    }
    this.map.on("mousedown", SECTION_BOUNDARY_LAYER_ID, (event) => {
      if (event.originalEvent.button !== 0) return;
      const properties = event.features?.[0]?.properties;
      const sectionId = properties?.sectionId;
      const boundary = properties?.boundary;
      if (typeof sectionId !== "string" || (boundary !== "start" && boundary !== "end")) return;
      event.preventDefault();
      this.draggedAnnotation = { kind: "section", sectionId, boundary };
      this.startAnnotationDrag();
    });
    this.map.on("mousemove", (event) => {
      const dragged = this.draggedAnnotation;
      if (!dragged) return;
      const coordinate: [number, number] = [event.lngLat.lng, event.lngLat.lat];
      if (dragged.kind === "marker") {
        source(this.map, MARKER_SOURCE_ID).setData(markerGeoJson(
          this.document,
          dragged.markerId,
          coordinate,
          this.markerAssetIds(),
          this.markerKinds(),
        ));
      } else {
        source(this.map, SECTION_BOUNDARY_SOURCE_ID).setData(sectionBoundaryGeoJson(
          this.document,
          dragged,
          coordinate,
        ));
      }
    });
    this.map.on("mouseup", (event) => {
      const dragged = this.draggedAnnotation;
      if (!dragged) return;
      this.draggedAnnotation = undefined;
      this.map.dragPan.enable();
      this.map.getCanvas().style.cursor = "grab";
      const coordinate = { longitude: event.lngLat.lng, latitude: event.lngLat.lat };
      this.emit(dragged.kind === "marker" ? {
        type: "marker.move",
        markerId: dragged.markerId,
        coordinate,
      } : {
        type: "section.boundary.move",
        sectionId: dragged.sectionId,
        boundary: dragged.boundary,
        coordinate,
      });
    });
  }

  private startAnnotationDrag(): void {
    this.map.dragPan.disable();
    this.map.getCanvas().style.cursor = "grabbing";
  }

  private addLineDragging(): void {
    this.map.on("mousedown", (event) => {
      if (
        this.document.geometryLocked
        || event.originalEvent.button !== 0
        || this.pointFeatureAt(event.point)
      ) return;
      const segmentId = this.segmentAt(event.point);
      if (!segmentId) return;
      event.preventDefault();
      this.lineDrag = {
        segmentId,
        start: { x: event.point.x, y: event.point.y },
        moved: false,
      };
      this.map.dragPan.disable();
      this.map.getCanvas().style.cursor = "grabbing";
    });
    this.map.on("mousemove", (event) => {
      const drag = this.lineDrag;
      if (!drag) return;
      const moved = drag.moved
        || Math.hypot(event.point.x - drag.start.x, event.point.y - drag.start.y) >= 4;
      this.lineDrag = { ...drag, moved };
      if (moved) {
        source(this.map, ROUTE_DRAG_SOURCE_ID).setData(lineDragGeoJson(
          this.document,
          drag.segmentId,
          { longitude: event.lngLat.lng, latitude: event.lngLat.lat },
        ));
      }
    });
    this.map.on("mouseup", (event) => {
      const drag = this.lineDrag;
      if (!drag) return;
      this.lineDrag = undefined;
      this.map.dragPan.enable();
      this.map.getCanvas().style.cursor = "grab";
      source(this.map, ROUTE_DRAG_SOURCE_ID).setData(emptyLineGeoJson());
      this.suppressClickUntil = Date.now() + 500;
      const coordinate = { longitude: event.lngLat.lng, latitude: event.lngLat.lat };
      if (drag.moved) this.emit({ type: "segment.move", segmentId: drag.segmentId, coordinate });
      else {
        // A click on a section must select that section, while a drag still
        // reshapes its underlying leg. Preserve the same hit priority as taps.
        const target = this.targetAt(event.point);
        this.queuePrimaryClick(() => this.emit({
          type: "target.activate", target,
          coordinate, screenPoint: { x: event.point.x, y: event.point.y }, trigger: "primary",
        }));
      }
    });
  }

  private waypointData(movedId?:string, movedCoordinate?:[number,number]) {
    return waypointGeoJson(this.document,movedId,movedCoordinate,this.options.waypointStyle,this.waypointRequests);
  }

  private targetCoordinate(target:RouteRendererTarget, fallback:Coordinate):Coordinate {
    return target.kind === "waypoint"
      ? routedWaypointCoordinates(this.document,this.waypointRequests).get(target.waypointId) ?? fallback
      : fallback;
  }

  private targetAt(point: Readonly<{ x: number; y: number }>): RouteRendererTarget {
    const waypoint = this.featureAt(point, WAYPOINT_HIT_LAYER_ID);
    const waypointId = waypoint?.properties?.waypointId ?? waypoint?.id;
    if (waypointId !== undefined) return { kind: "waypoint", waypointId: String(waypointId) };

    const marker = this.featureAt(point, MARKER_OVERLAP_ASSET_LAYER_ID)
      ?? this.featureAt(point, MARKER_ASSET_LAYER_ID)
      ?? this.featureAt(point, MARKER_LAYER_ID);
    const markerId = marker?.properties?.markerId ?? marker?.id;
    if (markerId !== undefined) return { kind: "marker", markerId: String(markerId) };

    const boundary = this.featureAt(point, SECTION_BOUNDARY_LAYER_ID);
    const boundarySectionId = boundary?.properties?.sectionId;
    if (boundarySectionId !== undefined) {
      return { kind: "section", sectionId: String(boundarySectionId) };
    }

    const section = this.featureAt(point, SECTION_LAYER_ID);
    const sectionId = section?.properties?.sectionId ?? section?.id;
    if (sectionId !== undefined) return { kind: "section", sectionId: String(sectionId) };

    const segmentId = this.segmentAt(point);
    if (segmentId) return { kind: "segment", segmentId };

    const alternative = this.featureAt(point, ALTERNATIVE_HIT_LAYER_ID);
    const alternativeId = alternative?.properties?.alternativeId ?? alternative?.id;
    return alternativeId === undefined
      ? { kind: "map" }
      : { kind: "alternative", alternativeId: String(alternativeId) };
  }

  private featureAt(point: Readonly<{ x: number; y: number }>, layerId: string) {
    return this.map.getLayer(layerId)
      ? this.map.queryRenderedFeatures([point.x, point.y], { layers: [layerId] })[0]
      : undefined;
  }

  private pointFeatureAt(point: Readonly<{ x: number; y: number }>): boolean {
    return this.map.queryRenderedFeatures([point.x, point.y], {
      layers: [
        WAYPOINT_HIT_LAYER_ID,
        MARKER_LAYER_ID,
        MARKER_ASSET_LAYER_ID,
        MARKER_OVERLAP_ASSET_LAYER_ID,
        SECTION_BOUNDARY_LAYER_ID,
      ],
    }).length > 0;
  }

  private segmentAt(point: Readonly<{ x: number; y: number }>): string | undefined {
    let nearest: Readonly<{ id: string; distance: number }> | undefined;
    for (const segment of this.document.segments) {
      for (let index = 0; index < segment.geometry.coordinates.length - 1; index += 1) {
        const start = segment.geometry.coordinates[index];
        const end = segment.geometry.coordinates[index + 1];
        if (!start || !end) continue;
        const distance = pointToSegmentDistance(
          point,
          this.map.project(toLngLat(start)),
          this.map.project(toLngLat(end)),
        );
        if (!nearest || distance < nearest.distance) nearest = { id: segment.id, distance };
      }
    }
    return nearest && nearest.distance <= 12 ? nearest.id : undefined;
  }

  private imageRegistry() {
    return this.options.assets ?? this.options.markerAssets;
  }

  private mountContribution(contribution: MapGlContribution): void {
    if (contribution.renderers && !contribution.renderers.includes(this.runtime.id)) return;
    try {
      const session = contribution.mount({
        map: this.map,
        rendererId: this.runtime.id,
        container: this.container,
        assets: this.imageRegistry(),
        imageId: (assetId, use) => `${use === "direction"
          ? ROUTE_ARROW_IMAGE_PREFIX
          : use === "pattern" ? LINE_PATTERN_IMAGE_PREFIX : MARKER_IMAGE_PREFIX}${assetId}`,
        getDocument: () => this.document,
      });
      this.contributionSessions.set(contribution.id, session ?? {});
    } catch (error) {
      this.emit({
        type: "renderer.error",
        error: error instanceof Error ? error : new Error(String(error)),
      });
    }
  }

  private removeContribution(id: string): void {
    const session = this.contributionSessions.get(id);
    if (!session) return;
    try {
      session.destroy?.();
    } catch (error) {
      this.emit({
        type: "renderer.error",
        error: error instanceof Error ? error : new Error(String(error)),
      });
    }
    this.contributionSessions.delete(id);
  }

  private markerAssetIds() {
    return new Set((this.imageRegistry()?.values() ?? []).map(({ id }) => id));
  }

  private markerKinds() {
    return new globalThis.Map(
      (this.options.markerKinds?.values() ?? []).map((kind) => [kind.id, kind]),
    );
  }

  private updateRendererImage(change: RendererImageRegistryChange) {
    const assetId = change.type === "set" ? change.asset.id : change.id;
    for (const prefix of [MARKER_IMAGE_PREFIX, ROUTE_ARROW_IMAGE_PREFIX, LINE_PATTERN_IMAGE_PREFIX]) {
      const id = `${prefix}${assetId}`;
      if (this.map.hasImage(id)) this.map.removeImage(id);
    }
    if (change.type === "set") this.setRendererImage(change.asset);
    this.render();
  }

  private setRendererImage(asset: RendererImageAsset) {
    for (const prefix of [MARKER_IMAGE_PREFIX, ROUTE_ARROW_IMAGE_PREFIX, LINE_PATTERN_IMAGE_PREFIX]) {
      const id = `${prefix}${asset.id}`;
      if (this.map.hasImage(id)) this.map.removeImage(id);
      this.map.addImage(id, asset.image, {
        pixelRatio: asset.pixelRatio ?? 1,
        sdf: asset.sdf ?? false,
      });
    }
  }

  private renderAlternativeStyles(): void {
    if (this.alternativeAnimationFrame !== undefined) {
      cancelAnimationFrame(this.alternativeAnimationFrame);
      this.alternativeAnimationFrame = undefined;
    }
    for (const id of [...this.alternativeStyleResources].reverse()) {
      if (this.map.getLayer(id)) this.map.removeLayer(id);
      if (this.map.getSource(id)) this.map.removeSource(id);
    }
    const resources: string[] = [];
    const groups = new globalThis.Map<string, number[]>();
    this.alternatives.forEach((alternative, index) => {
      const key = alternative.gradientGroup ?? alternative.id;
      const indices = groups.get(key) ?? [];
      indices.push(index);
      groups.set(key, indices);
    });
    this.alternativeGradientRanges = [];
    for (const indices of groups.values()) {
      const ranges = lineProgressRanges(indices.map(index => this.alternatives[index]!.geometry.coordinates));
      indices.forEach((index, part) => { this.alternativeGradientRanges[index] = ranges[part]!; });
    }
    this.alternatives.forEach((alternative, index) => {
      const style = alternative.style;
      if (!style || (!style.pattern?.id && !style.dash && (style.gradient?.length ?? 0) < 2)) return;
      const sourceId = `${ALTERNATIVE_SOURCE_ID}-style-${index}`;
      this.map.addSource(sourceId, {
        type: "geojson",
        lineMetrics: true,
        data: alternativeGeoJson([alternative]),
      });
      resources.push(sourceId);
      const width = style.width ?? alternative.width ?? 4;
      const opacity = style.opacity ?? alternative.opacity ?? 0.72;
      if (style.dash) {
        const casingId = `${sourceId}-casing`;
        this.map.addLayer({
          id: casingId, type: "line", source: sourceId,
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": "#ffffff", "line-width": width + 3,
            "line-opacity": opacity * 0.72,
            "line-dasharray": style.dash.map(value => value * width / (width + 3)),
          },
        }, ALTERNATIVE_LABEL_LAYER_ID);
        resources.push(casingId);
        if (!style.pattern?.id && (style.gradient?.length ?? 0) < 2) {
          const layerId = `${sourceId}-solid`;
          this.map.addLayer({
            id: layerId, type: "line", source: sourceId,
            layout: { "line-cap": "round", "line-join": "round" },
            paint: {
              "line-color": style.color ?? alternative.color ?? "#64748b",
              "line-width": width, "line-opacity": opacity,
              "line-dasharray": [...style.dash],
            },
          }, ALTERNATIVE_LABEL_LAYER_ID);
          resources.push(layerId);
        }
      }
      if ((style.gradient?.length ?? 0) >= 2) {
        const layerId = `${sourceId}-gradient`;
        this.map.addLayer({
          id: layerId,
          type: "line",
          source: sourceId,
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-gradient": toMapGlLineGradient(style, 0, this.alternativeGradientRanges[index]),
            "line-opacity": style.opacity ?? alternative.opacity ?? 0.72,
            "line-width": width,
            ...(style.dash ? { "line-dasharray": [...style.dash] } : {}),
          },
        }, ALTERNATIVE_LABEL_LAYER_ID);
        resources.push(layerId);
      }
      if (style.pattern?.id) {
        const layerId = `${sourceId}-pattern`;
        this.map.addLayer({
          id: layerId,
          type: "line",
          source: sourceId,
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-pattern": linePatternId(style.pattern.id),
            "line-opacity": style.opacity ?? alternative.opacity ?? 0.72,
            "line-width": width,
            ...(style.dash ? { "line-dasharray": [...style.dash] } : {}),
          },
        }, ALTERNATIVE_LABEL_LAYER_ID);
        resources.push(layerId);
      }
    });
    this.alternativeStyleResources = resources;
    this.renderAlternativeAnimation();
  }

  private renderAlternativeAnimation(): void {
    const animated = this.alternatives.some(({ style }) => (
      style?.gradientAnimation?.enabled === true && (style.gradient?.length ?? 0) >= 2
    ));
    if (!animated || this.alternativeAnimationFrame !== undefined) return;

    this.alternativeAnimationStartedAt = this.animationEpoch;
    const animate = (now: number) => {
      this.alternatives.forEach(({ style }, index) => {
        if (style?.gradientAnimation?.enabled !== true || (style.gradient?.length ?? 0) < 2) return;
        const layerId = `${ALTERNATIVE_SOURCE_ID}-style-${index}-gradient`;
        if (!this.map.getLayer(layerId)) return;
        const duration = Math.max(250, Math.min(
          60_000,
          style.gradientAnimation.durationMs ?? 3_000,
        ));
        const phase = 1 - (now - this.alternativeAnimationStartedAt) / duration % 1;
        this.map.setPaintProperty(layerId, "line-gradient", toMapGlLineGradient(style, phase, this.alternativeGradientRanges[index]));
      });
      this.alternativeAnimationFrame = requestAnimationFrame(animate);
    };
    this.alternativeAnimationFrame = requestAnimationFrame(animate);
  }

  private render(): void {
    if (!this.ready) return;

    const previous = this.renderedDocument;
    const geometryChanged = !previous || previous.segments !== this.document.segments;
    if (geometryChanged || previous?.labels?.routeName !== this.document.labels?.routeName
      || activeRouteName(previous!) !== activeRouteName(this.document)) {
      source(this.map, ROUTE_SOURCE_ID).setData(this.routeData = routeGeoJson(this.document));
    }
    if (geometryChanged) source(this.map, ROUTE_HIT_SOURCE_ID).setData(segmentGeoJson(this.document));
    source(this.map, SECTION_SOURCE_ID).setData(sectionGeoJson(this.document));
    this.renderSectionAnimation();
    source(this.map, SECTION_BOUNDARY_SOURCE_ID).setData(sectionBoundaryGeoJson(this.document));
    source(this.map, MARKER_SOURCE_ID).setData(markerGeoJson(
      this.document,
      undefined,
      undefined,
      this.markerAssetIds(),
      this.markerKinds(),
    ));
    if (!previous || previous.waypoints !== this.document.waypoints || geometryChanged) {
      source(this.map, WAYPOINT_SOURCE_ID).setData(this.waypointData());
    }
    this.renderedDocument = this.document;
    this.renderGradient();
    this.map.setPaintProperty(ROUTE_LAYER_ID, "line-opacity", this.document.style.opacity ?? 1);
    this.map.setPaintProperty(ROUTE_PATTERN_LAYER_ID, "line-opacity", this.document.style.opacity ?? 1);
    const lineWidth = this.document.style.width ?? 5;
    const dash = this.document.style.dash;
    // Dash lengths use multiples of each layer's width. Scale the outline and
    // shadow so their gaps align with the colored stroke instead of bridging it.
    const casingWidth = lineWidth + (this.options.routeAppearance?.casingWidth ?? 4);
    const shadowWidth = lineWidth + (this.options.routeAppearance?.shadowWidth ?? 7);
    this.map.setPaintProperty(ROUTE_CASING_LAYER_ID, "line-dasharray", dash?.map(value => value * lineWidth / casingWidth) ?? [1, 0]);
    this.map.setPaintProperty(ROUTE_SHADOW_LAYER_ID, "line-dasharray", dash?.map(value => value * lineWidth / shadowWidth) ?? [1, 0]);
    this.map.setPaintProperty(ROUTE_PATTERN_LAYER_ID, "line-dasharray", dash ? [...dash] : [1, 0]);
    const opacity = this.document.style.opacity ?? 1;
    this.map.setPaintProperty(ROUTE_CASING_LAYER_ID, "line-opacity", opacity * (this.options.routeAppearance?.casingOpacity ?? 0.88));
    this.map.setPaintProperty(ROUTE_SHADOW_LAYER_ID, "line-opacity", opacity * (this.options.routeAppearance?.shadowOpacity ?? 0.18));
    this.map.setPaintProperty(ROUTE_LAYER_ID, "line-width", lineWidth);
    this.map.setPaintProperty(ROUTE_PATTERN_LAYER_ID, "line-width", lineWidth);
    this.map.setPaintProperty(
      ROUTE_CASING_LAYER_ID,
      "line-width",
      lineWidth + (this.options.routeAppearance?.casingWidth ?? 4),
    );
    this.map.setPaintProperty(
      ROUTE_SHADOW_LAYER_ID,
      "line-width",
      lineWidth + (this.options.routeAppearance?.shadowWidth ?? 7),
    );
    this.map.setPaintProperty(
      ROUTE_LAYER_ID,
      "line-dasharray",
      this.document.style.dash ? [...this.document.style.dash] : [1, 0],
    );
    const patternId = this.document.style.pattern?.id;
    this.map.setLayoutProperty(ROUTE_PATTERN_LAYER_ID, "visibility", patternId ? "visible" : "none");
    if (patternId) {
      const imageId = linePatternId(patternId);
      if (this.map.hasImage(imageId)) {
        this.map.setPaintProperty(ROUTE_PATTERN_LAYER_ID, "line-pattern", imageId);
      }
    }
    const direction = this.document.style.direction;
    this.map.setLayoutProperty(
      ROUTE_ARROW_LAYER_ID,
      "visibility",
      direction?.enabled === false ? "none" : "visible",
    );
    const requestedIcon = directionIconId(direction?.icon ?? "chevron");
    this.map.setLayoutProperty(
      ROUTE_ARROW_LAYER_ID,
      "icon-image",
      this.map.hasImage(requestedIcon) ? requestedIcon : directionIconId("chevron"),
    );
    this.map.setPaintProperty(ROUTE_ARROW_LAYER_ID, "icon-color", direction?.color ?? "#ffffff");
    this.map.setPaintProperty(
      ROUTE_ARROW_LAYER_ID,
      "icon-halo-color",
      direction?.haloColor ?? "rgba(0,0,0,0)",
    );
    this.map.setPaintProperty(ROUTE_ARROW_LAYER_ID, "icon-halo-width", direction?.haloWidth ?? 0);
    this.map.setPaintProperty(ROUTE_ARROW_LAYER_ID, "icon-opacity", direction?.opacity ?? 1);
    this.map.setLayoutProperty(ROUTE_ARROW_LAYER_ID, "icon-size", direction?.size ?? 0.95);
    this.map.setLayoutProperty(ROUTE_ARROW_LAYER_ID, "symbol-spacing", direction?.spacing ?? 160);
  }

  private syncGradientParts(): void {
    const enabled = (this.document.style.gradient?.length ?? 0) >= 2;
    if (this.gradientPartsSegments === this.document.segments && this.gradientPartsEnabled === enabled) return;
    for (const { id } of this.gradientParts) if (this.map.getLayer(id)) this.map.removeLayer(id);
    this.gradientParts = [];
    this.gradientPartsSegments = this.document.segments;
    this.gradientPartsEnabled = enabled;
    const features = this.routeData?.features ?? [];
    if (enabled && features.length > 1) {
      features.forEach((feature, index) => {
        const id = `${ROUTE_LAYER_ID}-gradient-part-${index}`;
        const range = { start: feature.properties.progressStart, end: feature.properties.progressEnd };
        this.map.addLayer({
          id, type: "line", source: ROUTE_SOURCE_ID,
          // String GeoJSON feature IDs are not preserved by every GL worker.
          filter: ["==", ["get", "routePart"], index],
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-gradient": toMapGlLineGradient(this.document.style, 0, range) },
        }, ROUTE_PATTERN_LAYER_ID);
        this.gradientParts.push({ id, range });
      });
    }
    this.map.setLayoutProperty(ROUTE_LAYER_ID, "visibility", this.gradientParts.length ? "none" : "visible");
  }

  private paintGradient(phase = 0): void {
    if (this.gradientParts.length) {
      for (const { id, range } of this.gradientParts) {
        this.map.setPaintProperty(id, "line-gradient", toMapGlLineGradient(this.document.style, phase, range));
      }
    } else {
      this.map.setPaintProperty(ROUTE_LAYER_ID, "line-gradient", toMapGlLineGradient(this.document.style, phase));
    }
  }

  private renderGradient(): void {
    this.syncGradientParts();
    for (const { id } of this.gradientParts) {
      this.map.setPaintProperty(id, "line-width", this.document.style.width ?? 5);
      this.map.setPaintProperty(id, "line-opacity", this.document.style.opacity ?? 1);
      this.map.setPaintProperty(id, "line-dasharray", this.document.style.dash ? [...this.document.style.dash] : [1, 0]);
    }
    const animation = this.document.style.gradientAnimation;
    const animated = animation?.enabled === true && (this.document.style.gradient?.length ?? 0) >= 2;
    if (!animated) {
      if (this.gradientAnimationFrame !== undefined) {
        cancelAnimationFrame(this.gradientAnimationFrame);
        this.gradientAnimationFrame = undefined;
      }
      this.paintGradient();
      return;
    }
    this.paintGradient(this.routeGradientPhase(performance.now()));
    if (this.gradientAnimationFrame !== undefined) return;
    const animate = (now: number) => {
      if (!this.ready || !this.map.getLayer(ROUTE_LAYER_ID)) {
        this.gradientAnimationFrame = requestAnimationFrame(animate);
        return;
      }
      this.paintGradient(this.routeGradientPhase(now));
      this.gradientAnimationFrame = requestAnimationFrame(animate);
    };
    this.gradientAnimationFrame = requestAnimationFrame(animate);
  }

  private routeGradientPhase(now: number): number {
    const duration = Math.max(250, Math.min(60_000, this.document.style.gradientAnimation?.durationMs ?? 3_000));
    return 1 - (now - this.animationEpoch) / duration % 1;
  }

  private renderSectionAnimation(): void {
    const animatedStyles = [this.document.style, ...this.document.sections.map(({ style }) => style)]
      .filter((style) => style?.animation?.enabled === true && (style.animation.type === "pulse" || this.options.decorativePatterns !== false));
    const animated = animatedStyles.length > 0;
    if (!animated) {
      if (this.sectionAnimationFrame !== undefined) {
        cancelAnimationFrame(this.sectionAnimationFrame);
        this.sectionAnimationFrame = undefined;
      }
      this.setSectionPulse(0);
      this.setPatternPhase(0);
      return;
    }
    if (this.sectionAnimationFrame !== undefined) return;

    this.sectionAnimationStartedAt = performance.now();
    const animate = (now: number) => {
      const activeStyles = [this.document.style, ...this.document.sections.map(({ style }) => style)]
        .filter((style) => style?.animation?.enabled === true && (style.animation.type === "pulse" || this.options.decorativePatterns !== false));
      const durations = activeStyles.map((style) => style?.animation?.durationMs ?? 1_500);
      const duration = Math.max(250, Math.min(60_000, durations[0] ?? 1_500));
      const progress = (now - this.sectionAnimationStartedAt) / duration % 1;
      this.setSectionPulse((Math.sin(progress * Math.PI * 2 - Math.PI / 2) + 1) / 2);
      if (
        activeStyles.some((style) => style?.animation?.type === "flow")
        && now - this.sectionPatternUpdatedAt >= 50
      ) {
        this.setPatternPhase(progress);
        this.sectionPatternUpdatedAt = now;
      }
      this.sectionAnimationFrame = requestAnimationFrame(animate);
    };
    this.sectionAnimationFrame = requestAnimationFrame(animate);
  }

  private setSectionPulse(pulse: number): void {
    this.map.setPaintProperty(SECTION_LAYER_ID, "line-opacity", [
      "*",
      ["get", "opacity"],
      ["case", ["==", ["get", "animationType"], "pulse"], 0.55 + pulse * 0.45, 1],
    ]);
    this.map.setPaintProperty(SECTION_LAYER_ID, "line-width", [
      "+",
      ["get", "width"],
      ["case", ["==", ["get", "animationType"], "pulse"], pulse * 3, 0],
    ]);
  }

  private setPatternPhase(phase: number): void {
    if(this.options.decorativePatterns===false)return;
    const customPatternIds = new Set(this.options.linePatterns?.map(({ id }) => id));
    for (const pattern of builtInLinePatterns(phase)) {
      if (customPatternIds.has(pattern.id)) continue;
      const id = linePatternId(pattern.id);
      if (this.map.hasImage(id)) this.map.updateImage(id, pattern.image);
    }
  }

  private emit(event: Parameters<RouteRendererListener>[0]): void {
    for (const listener of this.listeners) listener(event);
  }
}

function source(map: Map, id: string): GeoJSONSource {
  const value = map.getSource<GeoJSONSource>(id);
  if (!value) throw new Error(`MapLibre source ${id} was not found.`);
  return value;
}

// Presentation policy only: never strip stored appearance data from the editor.
function withoutDecorativePatterns(document: RouteDocument): RouteDocument {
  if (!document.style.pattern && !document.sections.some(section => section.style?.pattern)) return document;
  return {
    ...document,
    style: document.style.pattern ? { ...document.style, pattern: undefined } : document.style,
    sections: document.sections.map(section => section.style?.pattern
      ? { ...section, style: { ...section.style, pattern: undefined } }
      : section),
  };
}
