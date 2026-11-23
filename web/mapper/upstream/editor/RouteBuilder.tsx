import {MapTools} from "./MapTools";
import {variantName} from "../../variant-name";
import {routeContextActions,routeContextTitle,type RouteAction} from './route-context-actions';
import {buildRouteOverlays} from "./route-overlays";
import {CircuitLaps} from '../../CircuitLaps';
import {circuitTotals} from '../../circuit';
import {useRouteBranch} from "./useRouteBranch";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  coordinateDistanceMeters,
  lineCoordinateAt,
  nearestLineOffset,
  nearestRouteAnchor,
  routeElevationMetrics,
  RoutePlanner,
  type Coordinate,
  type RouteDocument,
  type RouteEnrichmentProvider,
  type RoutingProvider,
} from "@the-mapper/engine";

import {
  RendererImageRegistry,
  RouteContextActionRegistry,
  type RouteRenderer,
} from "@the-mapper/renderer";
import {GpxTools} from "./GpxTools";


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
import { useRouteSurfaces } from "./useRouteSurfaces";
import {surfaceLegendEntries} from "../../surface-overlays";
import {routeNameError} from "../../route-name";
import {featureFlags, editor, geocoder, draftStore, onLeaveFlush, surfaceAnalysisAvailable, createRoutingProvider as retkiRouter, createEnrichmentProvider as retkiEnricher} from "../../host";

const TAB_LABELS = {build: "Route", stops: "Cafés", style: "Line", play: "Play"};
type SidebarTab = keyof typeof TAB_LABELS;

const markerAssets = new RendererImageRegistry();
const defaultContextActions = new RouteContextActionRegistry();


export function RouteBuilder({
  contextActions = defaultContextActions,
  createRenderer,
  panelHeader,
  routingPreferences,
  ridePlan,
  stopFinder,
  assistantPanel,
  playback,
  panelActions,
  mapTools,
  onEditSection,
  onSelectCircuit,
  onPickCircuit,
  nameValidationAttempt = 0,
}: Readonly<{
  panelHeader?: ReactNode;
  routingPreferences?: ReactNode;
  ridePlan?: ReactNode;
  stopFinder?: (planner: RoutePlanner, markersVisible: boolean) => ReactNode;
  assistantPanel?: ReactNode;
  playback?: ReactNode;
  panelActions?: ReactNode;
  mapTools?: ReactNode;
  onEditSection(sectionId: string): void;
  onSelectCircuit(id?:string): void;
  onPickCircuit?(coordinate:Coordinate):void;
  nameValidationAttempt?:number;
  contextActions?: RouteContextActionRegistry;
  createRenderer: (dependencies: Readonly<{
    assets: RendererImageRegistry;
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
    alternatives: 1,
    debounceMs: 100,
  }); if (editor.document.segments.length) planner.acceptCurrentGeometry(); return planner; }, [routingProvider]);
  useEditorHistoryShortcuts(editor);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("build");
  const sidebarTabs: readonly SidebarTab[] = playback ? ["build", "stops", "style", "play"] : ["build", "stops", "style"];
  const [name, setName] = useState(route.name);
  const [nameTouched,setNameTouched]=useState(false);
  const nameInput=useRef<HTMLInputElement>(null);
  const nameError=nameTouched?routeNameError(name):'';
  const [drawerCollapsed,setDrawerCollapsed]=useState(true);
  useEffect(()=>{
    if(!nameValidationAttempt)return;
    setNameTouched(true);setDrawerCollapsed(false);
    const frame=requestAnimationFrame(()=>nameInput.current?.focus());
    return()=>cancelAnimationFrame(frame);
  },[nameValidationAttempt]);
  const routeMap = useRef<RouteMapHandle>(null);
  const mapShell = useRef<HTMLDivElement>(null);
  const [renderer] = useState<RouteRenderer>(() => (
    createRenderer({ assets: markerAssets, markerKinds })
  ));
  const [rendererError, setRendererError] = useState<string>();
  const [waypointsVisible, setWaypointsVisible] = useState(true);
  const [drawingMode, setDrawingMode] = useState<"manual" | "routed">("routed");
  const [compareVariants, setCompareVariants] = useState(false);
  const pendingWaypointAddition = useRef<Readonly<{
    document: RouteDocument;
    coordinate: Coordinate;
  }> | undefined>(undefined);
  const [failedConnection, setFailedConnection] = useState<Readonly<{
    coordinate: Coordinate;
    message: string;
  }>>();
  const [routeAction,setRouteAction]=useState<RouteAction>();
  const branch = useRouteBranch({
    editor, route, routingProvider, onStart: () => setWaypointsVisible(true), onMenuClose: () => setRouteAction(undefined),
  });
  const {branchDraft,setBranchDraft,finishBranch,finishBranchAtSegment,cancelBranch}=branch;
  const plannerState = useRoutePlanner(planner);
  const [dismissedRoutingError,setDismissedRoutingError] = useState<Error>();
  const draftStatus = useRouteDraft(editor, draftStore);
  // Both walk every coordinate; recompute only when the route itself changes.
  const circuit = useMemo(() => circuitTotals(route), [route]);
  const distanceKilometers = circuit.distance / 1_000;
  const elevation = useMemo(() => routeElevationMetrics(route), [route]);
  const connectedWaypointIds = new Set(route.segments.flatMap(({ startWaypointId, endWaypointId }) => (
    [startWaypointId, endWaypointId]
  )));
  const unroutedWaypoints = route.waypoints.filter((waypoint, index) => (
    index > 0 && !connectedWaypointIds.has(waypoint.id)
  ));
  const surfaceFacts = useRouteSurfaces({
    route, enrichmentProvider, surfaceAnalysisAvailable,
    plannerStatus: plannerState.status, hasUnroutedWaypoints: unroutedWaypoints.length > 0,
  });
  const routeActionTarget = routeAction?.target;
  const routeAlternatives = useMemo(() => buildRouteOverlays(route,{compareVariants,branchDraft,surfaceFacts}), [
    branchDraft,
    compareVariants,
    route.activeVariantId,
    route.variantNetwork,
    route.variants,
    route.waypoints,
    route.style,
    surfaceFacts,
  ]);

  useEffect(() => setName(route.name), [route.name]);
  // Closing or reloading the tab does not blur the name field; commit a typed
  // name before the page checks for unsaved changes and saves the draft.
  useEffect(() => onLeaveFlush(() => {
    const value = nameInput.current?.value;
    if (value === undefined || value === editor.document.name) return;
    const next = value.trim();
    if (next !== editor.document.name) editor.execute({ type: "route.rename", name: next });
  }), [editor]);
  useEffect(() => () => planner.destroy(), [planner]);
  useEffect(() => {
    if (plannerState.status === "success") {
      pendingWaypointAddition.current = undefined;
      return;
    }
    if (plannerState.status !== "error") return;
    const pending = pendingWaypointAddition.current;
    if (!pending) return;
    pendingWaypointAddition.current = undefined;
    // Only undo our own pending addition; never discard a newer user edit.
    if (editor.document !== pending.document) return;
    setFailedConnection({ coordinate: pending.coordinate, message: plannerState.error.message });
    editor.undo();
  }, [plannerState]);

  function commitRouteName() {
    const next = name.trim();
    setNameTouched(true);
    if (next !== route.name) editor.execute({ type: "route.rename", name: next });
    setName(next);
  }

  function renameRoute(event: FormEvent) {
    event.preventDefault();
    commitRouteName();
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
    if (start && end) pendingWaypointAddition.current = { document, coordinate };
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
        <MapTools
          route={route} editor={editor} distanceKm={distanceKilometers}
          climbingM={elevation ? circuit.gain ?? elevation.gainMeters : undefined}
          pointsVisible={waypointsVisible} onTogglePoints={() => setWaypointsVisible(visible => !visible)}
          onToggleLoop={toggleLoop} mapSettings={mapTools}
          onFit={() => routeMap.current?.fitToRoute()}
          onClear={() => {
            const cleared = editor.execute({ type: "route.clear" });
            void draftStore.save(cleared).catch(() => undefined);
            cancelBranch();
          }}
        />
        <div ref={mapShell} className="route-map-shell">
          <RouteMap
            ref={routeMap}
            className="route-map"
            document={route}
            renderer={renderer}
            routeAlternatives={routeAlternatives}
            waypointsVisible={waypointsVisible}
            onMapClick={(coordinate) => {
              if(onPickCircuit){setRouteAction(undefined);onPickCircuit(coordinate);return;}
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
              if(onPickCircuit){setRouteAction(undefined);if(trigger==="primary")onPickCircuit(coordinate);return;}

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
              if (!featureFlags.sections) return;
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
              defaultActions={routeContextActions({sectionsEnabled:featureFlags.sections,route,routeAction,editor,planner,branch,onEditSection,setRouteAction,extendRouteAt,addWaypointAt,applyRouteAction,removeWaypoint})}
              title={routeContextTitle(route,routeAction)}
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
            route={featureFlags.sections?route:{...route,sections:[]}}
            additionalEntries={surfaceLegendEntries(surfaceFacts ?? [])}
          />
        </div>

        <aside className="editor-panel" aria-label="Route controls" data-collapsed={drawerCollapsed}>
          <button type="button" className="retki-mobile-drawer-toggle" aria-label={drawerCollapsed?"Edit route":"Hide route controls"} aria-expanded={!drawerCollapsed} onClick={()=>setDrawerCollapsed(!drawerCollapsed)}>{drawerCollapsed?"Edit":"Hide route controls"}<span aria-hidden="true">{drawerCollapsed?"＋":"−"}</span></button>
          {panelHeader}
          <form className="route-identity" aria-label="Route name" onSubmit={renameRoute}>
            <label>
              <span className="visually-hidden">Route name</span>
              <input ref={nameInput} aria-label="Route name" placeholder="Name your route" value={name} maxLength={100} required
                onInvalid={()=>setNameTouched(true)} aria-invalid={!!nameError} aria-describedby={nameError?'route-name-error':undefined}
                onChange={(event) => setName(event.target.value)}
                onBlur={commitRouteName}
                onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); setName(route.name); } }}
              />
            </label>
            {nameError&&<p id="route-name-error" className="route-name-error" role="alert">{nameError}</p>}
          </form>
          <div className="studio-overview" aria-label="Route overview">
            <div><strong>{distanceKilometers.toFixed(1)}<small> km</small></strong><span>Distance</span></div>
            <div><strong>{elevation ? Math.round(circuit.gain ?? elevation.gainMeters) : '—'}<small> m</small></strong><span>Climbing</span></div>
          </div>
          {routingPreferences}
          <div className="studio-tabs" role="tablist" aria-label="Route tools">
            {sidebarTabs.map((tab, index, tabs) => <button key={tab} id={`studio-tab-${tab}`} role="tab" type="button"
              aria-selected={sidebarTab === tab} aria-controls={`studio-panel-${tab}`} tabIndex={sidebarTab === tab ? 0 : -1}
              onClick={() => setSidebarTab(tab)} onKeyDown={event => {
                const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1;
                if (next < 0) return; event.preventDefault(); setSidebarTab(tabs[next]);
                event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
              }}>{TAB_LABELS[tab]}</button>)}
          </div>
          {(route.variants?.length ?? 0) > 1 && <label className="route-variant-picker">
            <span>Editing variant</span>
            <select aria-label="Active route variant" value={route.activeVariantId}
              onChange={event => editor.execute({ type: "variant.select", variantId: event.target.value })}>
              {route.variants?.map(variant => <option key={variant.id} value={variant.id}>{variantName(variant.name)}</option>)}
            </select>
          </label>}
          <div className="editor-panel__scroll">
          {draftStatus === "recovered" && <p className="draft-recovery-notice" role="status">Recovered your local draft. Save to keep these changes.</p>}
          {draftStatus === "error" && <p className="notice is-error" role="alert">Local recovery is unavailable. Save your route or download GPX before closing this tab.</p>}
          {assistantPanel}
          <div className="studio-page" id="studio-panel-build" role="tabpanel" aria-labelledby="studio-tab-build" hidden={sidebarTab !== "build"}>
          {<LocationSearch
            provider={geocoder}
            onResult={(result) => {
              routeMap.current?.focus(result.coordinate);
              if (route.waypoints.length === 0) addWaypointAt(result.coordinate);
            }}
            onCurrentLocation={(coordinate) => routeMap.current?.focus(coordinate)}
          />}
          {rendererError && <p className="notice is-error" role="alert">Map rendering failed: {rendererError}</p>}
          <details className="control-group">
            <summary>Drawing options <small>{route.waypoints.length} points</small></summary>
            <div className="control-body">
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
            </div>
          </details>
          {ridePlan}
          {featureFlags.crits&&route.waypoints.length>=2&&<details className="control-group">
            <summary>Laps for crits &amp; loops <span className="control-optional">Optional</span></summary>
            <div className="control-body"><CircuitLaps route={route} editor={editor} onSelect={onSelectCircuit}/></div>
          </details>}

          <RouteVariantsEditor
            editor={editor}
            route={route}
            compare={compareVariants}
            onCompareChange={setCompareVariants}
          />
          <GpxTools editor={editor} route={route}/>
          {plannerState.status === "routing" && <p className="notice" role="status">Calculating route…</p>}
          {plannerState.status === "error" && plannerState.error !== dismissedRoutingError && !failedConnection && (
            <div className="notice is-error" role="alert">
              <p>Routing failed: {plannerState.error.message}</p>
              <div className="notice-actions">
                <button type="button" onClick={() => planner.recalculate()}>Try again</button>
                <button type="button" onClick={() => setDismissedRoutingError(plannerState.error)}>Dismiss</button>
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
                <button type="button" onClick={() => setFailedConnection(undefined)}>Dismiss</button>
              </div>
            </div>
          )}
          </div>
          <div className="studio-page" id="studio-panel-stops" role="tabpanel" aria-labelledby="studio-tab-stops" hidden={sidebarTab !== "stops"}>
            {stopFinder?.(planner, waypointsVisible)}
            <MarkersEditor editor={editor} route={route} kinds={markerKinds} />
          </div>
          <div className="studio-page" id="studio-panel-style" role="tabpanel" aria-labelledby="studio-tab-style" hidden={sidebarTab !== "style"}>
            <RouteStyleEditor editor={editor} route={route} />
          </div>
          {playback&&<div className="studio-page" id="studio-panel-play" role="tabpanel" aria-labelledby="studio-tab-play" hidden={sidebarTab !== "play"}>{playback}</div>}

          </div>
          {panelActions && <footer className="editor-panel__actions" aria-label="Save route">{panelActions}</footer>}
        </aside>
      </div>
    </section>
  );
}
