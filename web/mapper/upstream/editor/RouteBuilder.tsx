import {variantName} from "../../variant-name";
import {CircuitLaps} from '../../CircuitLaps';
import {circuitTotals,circuitRepeatOptions,circuitIssue} from '../../circuit';
import {useRouteBranch, VARIANT_COLORS} from "./useRouteBranch";
import { DeleteButton } from "./DeleteButton";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  coordinate,
  coordinateDistanceMeters,
  lineCoordinateAt,
  nearestLineOffset,
  nearestRouteAnchor,
  routeDistanceMeters,
  routeElevationMetrics,
  routeVariantGeometries,
  RoutePlanner,
  type Coordinate,
  type RouteAlternativeSummary,
  type RouteDocument,
  type RouteEnrichmentProvider,
  type RouteSpanFact,
  type RoutingProvider,
} from "@the-mapper/engine";

import {
  MarkerAssetRegistry,
  RouteContextActionRegistry,
  type RouteContextAction,
  type RendererScreenPoint,
  type RouteRenderer,
  type RouteRendererTarget,
} from "@the-mapper/renderer";
import { exportGpxRoute, importGpxRoute } from "@the-mapper/gpx";


import {
  RouteMap,
  RouteContextMenu,
  useEditorHistoryShortcuts,
  useRouteDraft,
  useRouteEditor,
  useRoutePlanner,
  type RouteMapHandle,
} from "@the-mapper/react";
import { RouteStyleEditor } from "./RouteStyleEditor";
import { MarkersEditor } from "./MarkersEditor";
import { LocationSearch } from "./LocationSearch";
import { RouteLegend } from "./RouteLegend";
import { RouteVariantsEditor } from "./RouteVariantsEditor";
import { MapActionIcon } from "./MapActionIcon";
import { markerKinds } from "./marker-kinds";
import { MarkerKindPicker } from "./MarkerKindPicker";
import { SurfaceAnalysisEditor } from "./SurfaceAnalysisEditor";
import { errorMessage } from "../error-message";
import {geometryKey,savedSurfaceFacts,routedSurfaceFacts,routedSurfaceReport} from "../../surfaces";
import {surfaceOverlays, surfaceLegendEntries, surfaceStatusText} from "../../surface-overlays";
import {editor, geocoder, draftStore, surfaceAnalysisAvailable, createRoutingProvider as retkiRouter, createEnrichmentProvider as retkiEnricher} from "../../host";

const markerAssets = new MarkerAssetRegistry();
const defaultContextActions = new RouteContextActionRegistry();


export function RouteBuilder({
  contextActions = defaultContextActions,
  createRenderer,
  panelHeader,
  routingPreferences,
  panelActions,
  mapTools,
  onEditSection,
  onSelectCircuit,
}: Readonly<{
  panelHeader?: ReactNode;
  routingPreferences?: ReactNode;
  panelActions?: ReactNode;
  mapTools?: ReactNode;
  onEditSection(sectionId: string): void;
  onSelectCircuit(id?:string): void;
  contextActions?: RouteContextActionRegistry;
  createRenderer: (dependencies: Readonly<{
    assets: MarkerAssetRegistry;
    markerKinds: typeof markerKinds;
  }>) => RouteRenderer;
}>) {
  const route = useRouteEditor(editor);
  const [routingProvider] = useState<RoutingProvider>(() => (
    retkiRouter()
  ));
  const [enrichmentProvider] = useState<RouteEnrichmentProvider>(() => (
    retkiEnricher()
  ));
  const planner = useMemo(() => { const planner = new RoutePlanner(editor, routingProvider, {
    alternatives: 2,
    debounceMs: 100,
  }); if (editor.document.segments.length) planner.acceptCurrentGeometry(); return planner; }, [routingProvider]);
  useEditorHistoryShortcuts(editor);
  const [name, setName] = useState(route.name);
  const [workspaceMode, setWorkspaceMode] = useState<"build" | "customize">("build");
  const customizeVariant = () => {
    setWorkspaceMode("customize");
    requestAnimationFrame(() => document.getElementById("route-appearance")?.scrollIntoView({block: "start"}));
  };
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [importError, setImportError] = useState<string>();
  const routeMap = useRef<RouteMapHandle>(null);
  const mapShell = useRef<HTMLDivElement>(null);
  const [renderer] = useState<RouteRenderer>(() => (
    createRenderer({ assets: markerAssets, markerKinds })
  ));
  const [rendererError, setRendererError] = useState<string>();
  const [waypointsVisible, setWaypointsVisible] = useState(true);
  const [drawingMode, setDrawingMode] = useState<"manual" | "routed">("routed");
  const [compareVariants, setCompareVariants] = useState(false);
  const [checkedSurface, setCheckedSurface] = useState<{shape:string;variant:string;facts:readonly RouteSpanFact[]}>();
  const surfaceShape = geometryKey(route);
  const surfaceVariant = route.activeVariantId || 'primary';
  const surfaceFacts = useMemo(() => savedSurfaceFacts(route) ?? routedSurfaceFacts(route)
    ?? (checkedSurface?.shape===surfaceShape && checkedSurface.variant===surfaceVariant ? checkedSurface.facts : undefined),
    [route.segments,route.extensions,route.activeVariantId,checkedSurface]);
  const [surfaceVisible, setSurfaceVisible] = useState(true);
  const [surfaceStatus, setSurfaceStatus] = useState<"idle" | "running">("idle");
  const [surfaceError, setSurfaceError] = useState<string>();
  const surfaceRequest = useRef<AbortController | undefined>(undefined);
  const automaticSurfaceAttempt = useRef<string>();
  const lastAutomaticSurfaceStart = useRef(0);
  const pendingWaypointAddition = useRef<Readonly<{
    waypointId: string;
    coordinate: Coordinate;
  }> | undefined>(undefined);
  const [failedConnection, setFailedConnection] = useState<Readonly<{
    coordinate: Coordinate;
    message: string;
  }>>();
  const [routeAction, setRouteAction] = useState<Readonly<{
    target: RouteRendererTarget;
    coordinate: Coordinate;
    screenPoint: RendererScreenPoint;
  }>>();
  const {branchDraft, setBranchDraft, startBranch, startBranchFromSegment, finishBranchAtSegment, finishBranch, cancelBranch} = useRouteBranch({
    editor, route, routingProvider, onStart: () => setWaypointsVisible(true), onMenuClose: () => setRouteAction(undefined),
  });
  const plannerState = useRoutePlanner(planner);
  const draftStatus = useRouteDraft(editor, draftStore);
  const circuit = circuitTotals(route);
  const distanceKilometers = circuit.distance / 1_000;
  const elevation = routeElevationMetrics(route);
  const hasManualGeometry = route.segments.some(({ source }) => source?.providerId === "manual");
  const connectedWaypointIds = new Set(route.segments.flatMap(({ startWaypointId, endWaypointId }) => (
    [startWaypointId, endWaypointId]
  )));
  const unroutedWaypoints = route.waypoints.filter((waypoint, index) => (
    index > 0 && !connectedWaypointIds.has(waypoint.id)
  ));
  const routeActionTarget = routeAction?.target;
  const stage = branchDraft
    ? {
        title: branchDraft.status === "routing" ? "Routing alternate path" : "Drawing alternate path",
        instruction: branchDraft.status === "routing"
          ? "Wait for the branch to finish before editing the route."
          : "Click open map for shaping points, then click the route where this option rejoins.",
      }
    : routeStage(route, plannerState.status, drawingMode);
  const routeAlternatives = useMemo(() => {
    const variants = compareVariants ? (route.variants ?? []).flatMap((variant, rank) => (
      variant.id === route.activeVariantId
        ? []
        : routeVariantGeometries(variant, route.variantNetwork).map((geometry, geometryIndex) => ({
            id: `variant:${variant.id}:${geometryIndex}`,
            geometry,
            style: variant.style ?? { color: variant.color },
            label: geometryIndex === 0
              ? `${String.fromCharCode(65 + rank)} · ${variant.name.replace(/^[A-Z]\s*·\s*/, "")}`
              : "",
          }))
    )) : [];
    const activeVariant = route.variants?.find(({ id }) => id === route.activeVariantId);
    const assignedBranchIds = new Set(activeVariant?.branchAssignments?.map(({ branchId }) => branchId));
    const branches = compareVariants && activeVariant
      ? (route.variantNetwork?.branches ?? []).flatMap((branch) => {
          const startIndex = activeVariant.waypointIds?.indexOf(branch.startWaypointId) ?? -1;
          const endIndex = activeVariant.waypointIds?.indexOf(branch.endWaypointId) ?? -1;
          if (assignedBranchIds.has(branch.id) || startIndex === -1 || endIndex <= startIndex) return [];
          const owner = route.variants?.find(({ id }) => id === branch.id);
          return routeVariantGeometries(branch, route.variantNetwork).map((geometry, geometryIndex) => ({
            id: `branch:${branch.id}:${geometryIndex}`,
            geometry,
            style: owner?.style ?? { color: owner?.color ?? "#f59e0b" },
            label: geometryIndex === 0 ? `Use ${branch.name.replace(/^[A-Z]\s*·\s*/, "")}` : "",
          }));
        })
      : [];
    const start = route.waypoints.find(({ id }) => id === branchDraft?.startWaypointId)?.coordinate;
    const draft = start && branchDraft && branchDraft.via.length > 0
      ? [{
          id: "draft:branch",
          geometry: { type: "LineString" as const, coordinates: [start, ...branchDraft.via] },
          color: "#f59e0b",
          opacity: 0.9,
          width: 4,
          label: "Branch draft",
        }]
      : [];
    const surfaces = surfaceVisible ? surfaceOverlays(route, surfaceFacts ?? []) : [];
    if (plannerState.status !== "success") return [...variants, ...branches, ...draft, ...surfaces];
    const suggestions = rankAlternatives(plannerState.alternatives).flatMap((alternative, rank) => (
      alternative.index === plannerState.selectedIndex ? [] : [{
        id: `provider:${alternative.index}`,
        geometry: alternative.geometry,
        label: `Suggestion ${rank + 1}${alternative.distanceMeters === undefined
          ? ""
          : ` · ${(alternative.distanceMeters / 1_000).toFixed(1)} km`}`,
      }]
    ));
    return [...variants, ...branches, ...draft, ...suggestions, ...surfaces];
  }, [
    branchDraft,
    compareVariants,
    plannerState,
    route.activeVariantId,
    route.variantNetwork,
    route.variants,
    route.waypoints,
    surfaceFacts,
    surfaceVisible,
  ]);

  useEffect(() => setName(route.name), [route.name]);
  useEffect(() => () => planner.destroy(), [planner]);
  useEffect(() => {
    surfaceRequest.current?.abort();
    const saved = savedSurfaceFacts(route);
    setSurfaceError(undefined);
    setSurfaceStatus("idle");
    const key = `${route.activeVariantId || 'primary'}:${geometryKey(route)}`;
    if (!surfaceAnalysisAvailable || hasManualGeometry || !route.segments.length || saved
      || plannerState.status === "routing" || plannerState.status === "error"
      || unroutedWaypoints.length || automaticSurfaceAttempt.current === key) return;
    // One background attempt after editing settles. Failures wait for an explicit
    // retry or a new shape; edits/unmount cancel both the timer and stale request.
    const nativeComplete = routedSurfaceReport(route)?.complete;
    const timer = setTimeout(() => {
      if (!nativeComplete) lastAutomaticSurfaceStart.current = Date.now();
      void analyzeSurfaces().then(completed => { if (completed) automaticSurfaceAttempt.current = key; });
    }, nativeComplete ? 0 : Math.max(2000, 15000 - (Date.now() - lastAutomaticSurfaceStart.current)));
    return () => { clearTimeout(timer); surfaceRequest.current?.abort(); };
  }, [enrichmentProvider, hasManualGeometry, plannerState.status, surfaceShape, surfaceVariant]);
  useEffect(() => {
    if (plannerState.status === "success") {
      pendingWaypointAddition.current = undefined;
      return;
    }
    if (plannerState.status !== "error") return;
    const pending = pendingWaypointAddition.current;
    if (!pending) return;
    pendingWaypointAddition.current = undefined;
    setFailedConnection({ coordinate: pending.coordinate, message: plannerState.error.message });
    editor.execute({ type: "waypoint.remove", waypointId: pending.waypointId }, { history: "ignore" });
  }, [plannerState]);

  function commitRouteName() {
    const next = name.trim();
    if (!next) { setName(route.name); return; }
    if (next !== route.name) editor.execute({ type: "route.rename", name: next });
    setName(next);
  }

  function renameRoute(event: FormEvent) {
    event.preventDefault();
    commitRouteName();
  }

  async function analyzeSurfaces() {
    if (!surfaceAnalysisAvailable) return false;
    surfaceRequest.current?.abort();
    const request = new AbortController();
    surfaceRequest.current = request;
    setSurfaceStatus("running");
    setSurfaceError(undefined);
    try {
      const result = await enrichmentProvider.enrich(route, { signal: request.signal });
      if (request.signal.aborted) return false;
      setCheckedSurface({shape:geometryKey(route),variant:route.activeVariantId || 'primary',facts:result.facts.filter((fact): fact is RouteSpanFact => (
        fact.kind === "span" && fact.category === "surface"
      ))});
    } catch (cause) {
      if (!request.signal.aborted) setSurfaceError(errorMessage(cause));
    } finally {
      if (surfaceRequest.current === request) {
        surfaceRequest.current = undefined;
        setSurfaceStatus("idle");
      }
    }
    return !request.signal.aborted;
  }

  function addWaypointAt(coordinate: Coordinate) {
    if (planner.state.status === "routing") return;
    setFailedConnection(undefined);
    const index = route.waypoints.length;
    const start = route.waypoints.at(-1);
    const document = editor.execute({
      type: "waypoint.add",
      coordinate,
      name: `Waypoint ${index + 1}`,
    });
    const end = document.waypoints.at(-1);
    if (start && end) pendingWaypointAddition.current = { waypointId: end.id, coordinate };
  }

  function addManualWaypointAt(coordinate: Coordinate) {
    setFailedConnection(undefined);
    const start = editor.document.waypoints.at(-1);
    const document = editor.execute({
      type: "waypoint.add",
      coordinate,
      name: `Waypoint ${route.waypoints.length + 1}`,
    });
    const end = document.waypoints.at(-1);
    if (!start || !end) return;
    const segment = {
      id: crypto.randomUUID(),
      startWaypointId: start.id,
      endWaypointId: end.id,
      geometry: {
        type: "LineString" as const,
        coordinates: [start.coordinate, end.coordinate],
      },
      source: { providerId: "manual" },
      distanceMeters: coordinateDistanceMeters(start.coordinate, end.coordinate),
    };
    editor.execute({
      type: "segments.replace",
      segments: [...document.segments, segment],
    }, { history: "ignore" });
    planner.acceptCurrentGeometry();
  }

  function toggleLoop() {
    if (route.closed) {
      editor.execute({ type: "route.openLoop" });
      return;
    }
    editor.execute({ type: "route.closeLoop" });
  }

  function moveWaypoint(waypointId: string, coordinate: Coordinate) {
    editor.execute({ type: "waypoint.move", waypointId, coordinate });
  }

  function extendRouteAt(coordinate: Coordinate) {
    if (drawingMode === "manual") addManualWaypointAt(coordinate);
    else addWaypointAt(coordinate);
  }

  function applyRouteAction(
    segmentId: string,
    coordinate: Coordinate,
    action: "marker" | "waypoint" = "waypoint",
  ) {
    if (planner.state.status === "routing") return;
    const segment = route.segments.find(({ id }) => id === segmentId);
    if (!segment) return;
    const anchor = {
      segmentId,
      offset: nearestLineOffset(segment.geometry, coordinate),
    };
    if (action === "marker") {
      const document = editor.execute({
        type: "marker.add",
        anchor,
      });
      const markerId = document.markers.at(-1)?.id;
      if (markerId && routeAction) {
        setRouteAction({ ...routeAction, target: { kind: "marker", markerId } });
      }
      return;
    }

    editor.execute({
      type: "waypoint.insert",
      segmentId,
      coordinate: lineCoordinateAt(segment.geometry, anchor.offset) ?? coordinate,
      name: `Waypoint ${route.waypoints.length + 1}`,
    });
  }

  function removeWaypoint(waypointId: string) {
    editor.execute({ type: "waypoint.remove", waypointId });
  }

  async function importGpx(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("Choose a GPX file smaller than 5 MiB.");
      editor.replaceDocument(importGpxRoute(await file.text(), { id: route.id }));
      setImportError(undefined);
    } catch (error) {
      setImportError(errorMessage(error, "GPX import failed."));
    } finally {
      event.target.value = "";
    }
  }

  function exportGpx() {
    const url = URL.createObjectURL(new Blob([exportGpxRoute(route, circuitRepeatOptions(route))], {
      type: "application/gpx+xml",
    }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileName(route.name)}.gpx`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function defaultContextMenuActions(): readonly RouteContextAction[] {
    if (!routeAction) return [];
    const target = routeAction.target;
    const anchor = target.kind === "section" ? nearestRouteAnchor(route, routeAction.coordinate) : undefined;
    const segment = route.segments.find(s => s.id === (target.kind === "segment" ? target.segmentId : anchor?.segmentId));
    const returnCoordinate = segment
      ? lineCoordinateAt(segment.geometry, nearestLineOffset(segment.geometry, routeAction.coordinate)) ?? routeAction.coordinate
      : routeAction.coordinate;
    const returnActions: RouteContextAction[] = !route.closed && route.waypoints.length > 1 ? [{
      id: "waypoint.return", label: "Route back here", group: "route", icon: "route.return",
      disabled: route.geometryLocked || plannerState.status === "routing",
      run: () => extendRouteAt(returnCoordinate),
    }] : [];
    if (target.kind === "map") {
      return [{
        id: "waypoint.add",
        label: "Add waypoint here",
        group: "route",
        icon: "waypoint.add",
        disabled: route.geometryLocked,
        run: () => addWaypointAt(routeAction.coordinate),
      }];
    }
    if (target.kind === "waypoint") {
      const index = route.waypoints.findIndex(({ id }) => id === target.waypointId);
      const waypoint = route.waypoints[index];
      if (branchDraft) {
        return [{
          id: "branch.finish",
          label: "Rejoin alternate path here",
          group: "alternate",
          icon: "branch.finish",
          disabled: branchDraft.status === "routing"
            || plannerState.status === "routing"
            || index <= route.waypoints.findIndex(({ id }) => id === branchDraft.startWaypointId),
          run: () => finishBranch(target.waypointId),
        }];
      }
      const actions: RouteContextAction[] = index < route.waypoints.length - 1 ? [...returnActions] : [];
      if (!route.closed && index > 0) actions.push({
        id: "waypoint.makeStart",
        label: "Make route start",
        group: "route",
        icon: "waypoint.start",
        disabled: route.geometryLocked,
        run: () => { editor.execute({ type: "waypoint.reorder", waypointId: target.waypointId, toIndex: 0 }); },
      });
      if (!route.closed && index !== route.waypoints.length - 1) actions.push({
        id: "waypoint.makeFinish",
        label: "Make route finish",
        group: "route",
        icon: "waypoint.finish",
        disabled: route.geometryLocked,
        run: () => { editor.execute({ type: "waypoint.reorder", waypointId: target.waypointId, toIndex: route.waypoints.length - 1 }); },
      });
      if (index < route.waypoints.length - 1) actions.push({
        id: "branch.start", label: "Draw alternate from here", group: "alternate", icon: "branch.start",
        disabled: route.geometryLocked || plannerState.status === "routing",
        run: () => startBranch(target.waypointId),
      });
      const outgoing = route.segments.find(({ startWaypointId }) => startWaypointId === target.waypointId);
      if (outgoing) actions.push({
        id: "segment.recalculateNext",
        label: "Route next segment again",
        group: "routing",
        icon: "route.refresh",
        disabled: plannerState.status === "routing",
        run: () => planner.recalculateSegment(outgoing.id),
      });
      if (waypoint && route.segments.length > 0) {
        const anchor = nearestRouteAnchor(route, waypoint.coordinate);
        if (anchor) {
          actions.push({
            id: "marker.add",
            label: "Add marker here",
            group: "annotations",
            icon: "marker.add",
            closeOnRun: false,
            run: () => {
              const document = editor.execute({
                type: "marker.add",
                anchor,
              });
              const markerId = document.markers.at(-1)?.id;
              if (markerId) {
                setRouteAction({ ...routeAction, target: { kind: "marker", markerId } });
              }
            },
          });
        }
      }
      actions.push({
        id: "waypoint.remove",
        label: "Remove waypoint",
        group: "danger",
        icon: "delete",
        tone: "danger",
        disabled: route.geometryLocked,
        run: () => removeWaypoint(target.waypointId),
      });
      return actions;
    }
    if (target.kind === "marker") return [{
      id: "marker.remove",
      label: "Remove marker",
      group: "danger",
      icon: "delete",
      tone: "danger",
      run: () => { editor.execute({ type: "marker.remove", markerId: target.markerId }); },
    }];
    if (target.kind === "section") return [...returnActions, {
      id: "section.edit",
      label: "Edit section",
      group: "section",
      icon: "section.edit",
      run: () => onEditSection(target.sectionId),
    }, {
      id: "section.remove",
      label: "Remove section",
      group: "danger",
      icon: "delete",
      tone: "danger",
      run: () => {
        editor.execute({ type: "section.remove", sectionId: target.sectionId });
      },
    }];
    if (target.kind !== "segment") return [];
    if (branchDraft) {
      return [
        {
          id: "branch.shape.add",
          label: "Add shaping point here",
          group: "alternate",
          icon: "point.add",
          run: () => setBranchDraft({
            ...branchDraft,
            via: [...branchDraft.via, routeAction.coordinate],
            error: undefined,
          }),
        },
        {
          id: "branch.finish",
          label: "Rejoin alternate path here",
          group: "alternate",
          icon: "branch.finish",
          disabled: branchDraft.status === "routing" || plannerState.status === "routing",
          run: () => finishBranchAtSegment(target.segmentId, routeAction.coordinate),
        },
      ];
    }
    return [
      ...returnActions,
      {
        id: "branch.start", label: "Draw alternate from here", group: "alternate", icon: "branch.start",
        disabled: route.geometryLocked || plannerState.status === "routing",
        run: () => startBranchFromSegment(target.segmentId, routeAction.coordinate),
      },
      {
        id: "marker.add",
        label: "Add marker",
        group: "annotations",
        icon: "marker.add",
        closeOnRun: false,
        run: () => applyRouteAction(target.segmentId, routeAction.coordinate, "marker"),
      },
      {
        id: "waypoint.insert",
        label: "Insert waypoint",
        group: "route",
        icon: "waypoint.add",
        disabled: route.geometryLocked,
        run: () => applyRouteAction(target.segmentId, routeAction.coordinate, "waypoint"),
      },
      {
        id: "segment.recalculate",
        label: "Route this segment again",
        group: "routing",
        icon: "route.refresh",
        disabled: plannerState.status === "routing",
        run: () => planner.recalculateSegment(target.segmentId),
      },
    ];
  }

  function contextMenuTitle(): string | undefined {
    const target = routeAction?.target;
    if (target?.kind === "waypoint") {
      const index = route.waypoints.findIndex(({ id }) => id === target.waypointId);
      return index === 0
        ? "Route start"
        : index === route.waypoints.length - 1 ? "Route finish" : `Waypoint ${index + 1}`;
    }
    if (target?.kind === "marker") {
      return route.markers.find(({ id }) => id === target.markerId)?.label ?? "Marker";
    }
    if (target?.kind === "section") {
      return route.sections.find(({ id }) => id === target.sectionId)?.name ?? "Route section";
    }
    return undefined;
  }

  return (
    <section className="editor-workspace" aria-label="Route editor">
      {draftStatus === "error" && <p className="notice is-error" role="alert">Local draft recovery is unavailable.</p>}
      {branchDraft && (
        <p className={`notice${branchDraft.error ? " is-error" : ""}`} role="status">
          {branchDraft.error ?? `${branchDraft.via.length} shaping point${branchDraft.via.length === 1 ? "" : "s"} added.`}{" "}
          {branchDraft.status === "drawing" && branchDraft.via.length > 0 && (
            <button type="button" onClick={() => setBranchDraft({
              ...branchDraft,
              via: branchDraft.via.slice(0, -1),
              error: undefined,
            })}>Undo point</button>
          )}{" "}
          <button type="button" onClick={cancelBranch}>Cancel branch</button>
        </p>
      )}

      <div className="editor-layout">
        <div ref={mapShell} className="route-map-shell">
          <div className="retki-map-tools" aria-label="Map presentation">
            {mapTools}
            <button
              type="button"
              disabled={route.waypoints.length === 0}
              onClick={() => routeMap.current?.fitToRoute()}
            >
              Fit route
            </button>
          </div>
          {(route.variants?.length ?? 0) > 0 && (
            <div className="variant-map-tabs" aria-label="Active route variant">
              {route.variants?.map((variant, index) => (
                <button
                  key={variant.id}
                  type="button"
                  aria-label={`Edit ${variant.name}`}
                  title={variant.name}
                  aria-pressed={variant.id === route.activeVariantId}
                  onClick={() => editor.execute({ type: "variant.select", variantId: variant.id })}
                >
                  <span style={{ background: variant.color ?? VARIANT_COLORS[index % VARIANT_COLORS.length] }} />
                  <span className="variant-tab-name">{variantName(variant.name)}</span>
                </button>
              ))}
              <button type="button" className="variant-style-action" onClick={customizeVariant}>Style variant</button>
            </div>
          )}
          <div className="map-guidance" role="status">
            <strong>{stage.title}</strong>
            <span>{stage.instruction}</span>
          </div>
          <RouteMap
            ref={routeMap}
            className="route-map"
            document={route}
            renderer={renderer}
            routeAlternatives={routeAlternatives}
            waypointsVisible={waypointsVisible}
            onMapClick={(coordinate) => {
              setRouteAction(undefined);
              if (branchDraft?.status === "drawing") {
                setBranchDraft({
                  ...branchDraft,
                  via: [...branchDraft.via, coordinate],
                  error: undefined,
                });
                return;
              }
              if (branchDraft?.status === "routing") return;
              if (!route.geometryLocked) {
                if (drawingMode === "manual") addManualWaypointAt(coordinate);
                else addWaypointAt(coordinate);
              }
            }}
            onRendererError={(error) => setRendererError(error.message)}
            onTargetActivate={(target, coordinate, screenPoint, trigger) => {

              if (branchDraft?.status === "drawing" && trigger === "primary") {
                if (target.kind === "waypoint") {
                  void finishBranch(target.waypointId);
                  return;
                }
                if (target.kind === "segment") {
                  finishBranchAtSegment(target.segmentId, coordinate);
                  return;
                }
                setBranchDraft({
                  ...branchDraft,
                  via: [...branchDraft.via, coordinate],
                  error: undefined,
                });
                setRouteAction(undefined);
                return;
              }
              if (target.kind === "alternative") {
                const [kind, id] = target.alternativeId.split(":", 2);
                if (kind === "variant" && id) {
                  editor.execute({ type: "variant.select", variantId: id });
                } else if (kind === "branch" && id && route.activeVariantId) {
                  editor.execute({
                    type: "variant.branch.assign",
                    variantId: route.activeVariantId,
                    branchId: id,
                  });
                } else if (kind === "provider") {
                  const index = Number(id);
                  if (Number.isInteger(index)) planner.selectAlternative(index);
                } else if (kind === "draft") {
                  return;
                }
                setRouteAction(undefined);
                return;
              }
              setRouteAction({ target, coordinate, screenPoint });
            }}
            onSegmentMove={(segmentId, coordinate) => {
              if (branchDraft) return;
              applyRouteAction(segmentId, coordinate);
            }}
            onWaypointMove={(waypointId, coordinate) => {
              if (!branchDraft && !route.geometryLocked) {
                moveWaypoint(waypointId, coordinate);
              }
            }}
            onMarkerMove={(markerId, coordinate) => {
              const anchor = nearestRouteAnchor(route, coordinate);
              if (anchor) editor.execute({ type: "marker.update", markerId, anchor });
            }}
            onSectionBoundaryMove={(sectionId, boundary, coordinate) => {
              const anchor = nearestRouteAnchor(route, coordinate);
              if (anchor) {
                editor.execute({ type: "section.update", sectionId, [boundary]: anchor });
              }
            }}
          />
          {routeAction && (
            <RouteContextMenu
              registry={contextActions}
              context={{
                document: route,
                target: routeAction.target,
                coordinate: routeAction.coordinate,
              }}
              defaultActions={defaultContextMenuActions()}
              title={contextMenuTitle()}
              renderIcon={(icon) => <MapActionIcon name={icon} />}
              className="route-action-popup"
              onClose={() => setRouteAction(undefined)}
              anchorPoint={routeAction.screenPoint}
              boundary={mapShell.current}
            >
              {routeActionTarget?.kind === "marker" && (
                <>
                  <MarkerKindPicker
                    editor={editor}
                    route={route}
                    markerId={routeActionTarget.markerId}
                    kinds={markerKinds}
                  />
                </>
              )}
            </RouteContextMenu>
          )}
          <RouteLegend
            route={route}
            additionalEntries={surfaceVisible ? surfaceLegendEntries(surfaceFacts ?? []) : []}
            status={surfaceStatus === "running"
              ? "Checking road surfaces…"
              : surfaceError
                ? "Surface check failed"
                : hasManualGeometry
                  ? "Surface unknown on manual segments"
                  : surfaceFacts ? surfaceStatusText(surfaceFacts) : undefined}
          />
        </div>

        <aside className="editor-panel" aria-label="Route controls">
          <div className="editor-panel__scroll">
          {draftStatus === "recovered" && <p className="draft-recovery-notice" role="status">Recovered your local draft. Save to keep these changes.</p>}
          {panelHeader}
          <form className="route-identity" aria-label="Route name" onSubmit={renameRoute}>
            <label>
              Route name
              <input value={name} maxLength={100} required
                onChange={(event) => setName(event.target.value)}
                onBlur={commitRouteName}
                onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); setName(route.name); } }}
              />
            </label>
          </form>
          {<LocationSearch
            provider={geocoder}
            onResult={(result) => {
              routeMap.current?.focus(result.coordinate);
              if (route.waypoints.length === 0) addWaypointAt(result.coordinate);
            }}
            onCurrentLocation={(coordinate) => routeMap.current?.focus(coordinate)}
          />}
          <section className="control-card route-summary" aria-label="Route summary">
            <dl className="route-stats">
              <div><dt>Distance</dt><dd>{distanceKilometers.toFixed(1)} km</dd></div>
              <div><dt>Climbing</dt><dd>{elevation ? `${Math.round(circuit.gain ?? elevation.gainMeters)} m` : "—"}</dd></div>
              <div><dt>Waypoints</dt><dd>{route.waypoints.length}</dd></div>
            </dl>
          </section>

          <div className="editor-toolbar">
            <div className="toolbar-group route-commands" aria-label="Route commands">
              <button
                type="button"
                disabled={route.geometryLocked || route.waypoints.length < 2}
                onClick={() => editor.execute({ type: "route.reverse" })}
              >
                Reverse
              </button>
              <button
                type="button"
                disabled={route.geometryLocked || (!route.closed && route.waypoints.length < 2)}
                onClick={toggleLoop}
              >
                {route.closed ? "Open loop" : "Close loop"}
              </button>
              <button type="button" disabled={!editor.canUndo} onClick={() => editor.undo()}>Undo</button>
              <button type="button" disabled={!editor.canRedo} onClick={() => editor.redo()}>Redo</button>
              <button
                type="button"
                aria-pressed={!waypointsVisible}
                onClick={() => setWaypointsVisible((visible) => !visible)}
              >
                {waypointsVisible ? "Hide points" : "Show points"}
              </button>
              <button
                className={confirmingClear ? "danger-button" : undefined}
                type="button"
                disabled={!hasRouteContent(route)}
                onClick={() => {
                  if (!confirmingClear) {
                    setConfirmingClear(true);
                    return;
                  }
                  const cleared = editor.execute({ type: "route.clear" });
                  void draftStore.save(cleared).catch(() => undefined);
                              cancelBranch();
                  setConfirmingClear(false);
                }}
              >
                {confirmingClear ? "Confirm clear" : "Clear"}
              </button>
              {confirmingClear && (
                <button type="button" onClick={() => setConfirmingClear(false)}>Cancel</button>
              )}
            </div>
          </div>
          {<nav className="workspace-mode" aria-label="Workspace view">
            <button
              type="button"
              aria-pressed={workspaceMode === "build"}
              onClick={() => setWorkspaceMode("build")}
            >
              Build
            </button>
            <button
              type="button"
              aria-pressed={workspaceMode === "customize"}
              onClick={customizeVariant}
            >
              Customize
            </button>
          </nav>}


          {rendererError && <p className="notice is-error" role="alert">Map rendering failed: {rendererError}</p>}
          {workspaceMode === "build" && (
            <>
              <fieldset className="route-drawing-mode">
                <legend>Drawing mode</legend>
                <button
                  type="button"
                  aria-pressed={drawingMode === "routed"}
                  onClick={() => setDrawingMode("routed")}
                >
                  Follow cycling paths
                </button>
                <button
                  type="button"
                  aria-pressed={drawingMode === "manual"}
                  onClick={() => setDrawingMode("manual")}
                >
                  Draw straight lines
                </button>
                <small>
                  {drawingMode === "manual"
                    ? "Use short clicks to trace a legal trail missing from routing data."
                    : "New points follow roads and trails allowed by the routing provider."}
                </small>
              </fieldset>
              {routingPreferences}
              <CircuitLaps route={route} editor={editor} onSelect={onSelectCircuit}/>
              <RouteVariantsEditor
                editor={editor}
                route={route}
                compare={compareVariants}
                onCompareChange={setCompareVariants}
                onCustomize={customizeVariant}
                assets={markerAssets}
              />

            </>
          )}
          {workspaceMode === "customize" && (
            <>
              <div id="route-appearance"><RouteStyleEditor editor={editor} route={route} assets={markerAssets} /></div>

            </>
          )}

          {plannerState.status === "routing" && <p className="notice" role="status">Calculating route…</p>}
          {plannerState.status === "success" && (
            <>
              <p className="notice is-success" role="status">
                Route ready
                {plannerState.routeCount > 1 ? ` (${plannerState.routeCount} alternatives)` : ""}.
              </p>
              {plannerState.alternatives.length > 1 && (
                <fieldset className="route-alternatives">
                  <legend>Routing suggestions</legend>
                  {rankAlternatives(plannerState.alternatives).map((alternative, rank) => (
                    <button
                      key={alternative.index}
                      type="button"
                      aria-pressed={alternative.index === plannerState.selectedIndex}
                      onClick={() => planner.selectAlternative(alternative.index)}
                    >
                      {String.fromCharCode(65 + rank)} · {difficultyLabel(rank, plannerState.alternatives.length)}
                      {alternative.distanceMeters === undefined
                        ? ""
                        : ` · ${(alternative.distanceMeters / 1_000).toFixed(1)} km`}
                      {alternative.climbingMeters === undefined
                        ? ""
                        : ` · ${Math.round(alternative.climbingMeters)} m climb`}
                    </button>
                  ))}
                </fieldset>
              )}
            </>
          )}
          {plannerState.status === "error" && !failedConnection && (
            <div className="notice is-error" role="alert">
              <p>Routing failed: {plannerState.error.message}</p>
              <div className="notice-actions">
                <button type="button" onClick={() => planner.recalculate()}>Try again</button>
                {unroutedWaypoints.length > 0 && (
                  <button type="button" onClick={() => editor.executeAll(unroutedWaypoints.map(({ id }) => ({
                    type: "waypoint.remove" as const,
                    waypointId: id,
                  })))}>
                    Remove {unroutedWaypoints.length} unrouted {unroutedWaypoints.length === 1 ? "point" : "points"}
                  </button>
                )}
              </div>
            </div>
          )}
          {failedConnection && (
            <div className="notice is-error" role="alert">
              <p>The last point was removed because it could not be connected.</p>
              <small>{failedConnection.message}</small>
              <div className="notice-actions">
                <button type="button" onClick={() => addWaypointAt(failedConnection.coordinate)}>
                  Try routing again
                </button>
                <button type="button" onClick={() => {
                  setDrawingMode("manual");
                  addManualWaypointAt(failedConnection.coordinate);
                }}>
                  Connect manually
                </button>
              </div>
            </div>
          )}

          {workspaceMode === "customize" && (
            <>
              <MarkersEditor editor={editor} route={route} kinds={markerKinds} />
              <SurfaceAnalysisEditor
                available={surfaceAnalysisAvailable}
                editor={editor}
                error={surfaceError}
                facts={surfaceFacts}
                hasManualGeometry={hasManualGeometry}
                onAnalyze={() => void analyzeSurfaces()}
                onVisibilityChange={setSurfaceVisible}
                provider={enrichmentProvider}
                route={route}
                status={surfaceStatus}
                visible={surfaceVisible}
              />
              <details className="control-group">
                <summary>GPX import &amp; export</summary>
                <div className="control-body">
                  <label>
                    Import GPX
                    <input type="file" accept=".gpx,application/gpx+xml" onChange={(event) => void importGpx(event)} />
                  </label>
                  <button type="button" disabled={route.segments.length === 0||!!circuitIssue(route)} onClick={exportGpx}>
                    Export GPX
                  </button>
                  {importError && <p role="alert">{importError}</p>}
                  {route.geometryLocked && (
                    <p>
                      Imported geometry is locked.{" "}
                      <button
                        type="button"
                        onClick={() => editor.execute({ type: "route.geometryLock", locked: false })}
                      >
                        Unlock
                      </button>
                    </p>
                  )}
                </div>
              </details>
            </>
          )}

          </div>
          {panelActions && <footer className="editor-panel__actions" aria-label="Save route">{panelActions}</footer>}
        </aside>
      </div>
    </section>
  );
}

function fileName(name: string) {
  return name.trim().toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "route";
}

function rankAlternatives(alternatives: readonly RouteAlternativeSummary[]) {
  return [...alternatives].sort((left, right) => difficultyScore(right) - difficultyScore(left));
}

function difficultyScore(alternative: RouteAlternativeSummary) {
  return (alternative.distanceMeters ?? 0) + (alternative.climbingMeters ?? 0) * 10;
}

function difficultyLabel(rank: number, count: number) {
  if (rank === 0) return "Harder";
  if (rank === count - 1) return "Easier";
  return "Moderate";
}

function hasRouteContent(route: RouteDocument) {
  return route.waypoints.length > 0
    || route.segments.length > 0
    || route.sections.length > 0
    || route.markers.length > 0;
}

function routeStage(
  route: RouteDocument,
  plannerStatus: "error" | "idle" | "routing" | "success",
  drawingMode: "manual" | "routed",
) {
  if (plannerStatus === "routing") {
    return { title: "Finding the best route…", instruction: "Editing is paused until routing finishes." };
  }

  if (route.geometryLocked) {
    return { title: "Add route details", instruction: "The imported track is protected from reshaping." };
  }
  if (route.waypoints.length === 0) {
    return { title: "Set your start", instruction: "Click the map or search for a place." };
  }
  if (route.segments.length === 0) {
    return {
      title: "Add a destination",
      instruction: drawingMode === "manual"
        ? "Click the map to draw a direct segment."
        : "Click the map and the route will follow cycling roads.",
    };
  }
  return {
    title: drawingMode === "manual" ? "Trace the missing path" : "Shape your route",
    instruction: drawingMode === "manual"
      ? "Click along the trail in short steps. Switch back when routing data resumes."
      : "Click open map to extend, drag the line to shape, or click the route for more actions.",
  };
}
