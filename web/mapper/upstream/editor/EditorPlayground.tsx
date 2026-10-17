import { ColorPicker } from "./ColorPicker";
import { DeleteButton } from "./DeleteButton";
import {
  lazy,
  Suspense,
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
  createRouteDocument,
  nearestLineOffset,
  nearestRouteAnchor,
  sliceLine,
  routeDistanceMeters,
  routeElevationMetrics,
  routeVariantGeometries,
  RouteEditor,
  RoutePlanner,
  type Coordinate,
  type RouteAnchor,
  type RouteAlternativeSummary,
  type RouteDocument,
  type RouteEnrichmentProvider,
  type RouteSpanFact,
  type RoutingProvider,
} from "@the-mapper/engine";

import { MapGlContributionRegistry } from "@the-mapper/map-gl";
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
import { AnnotationTypesEditor } from "./AnnotationTypesEditor";
import { MarkersEditor } from "./MarkersEditor";
import { LocationSearch } from "./LocationSearch";
import type { RoutingPreferences } from "./RoutingProviderEditor";
import { RouteLegend } from "./RouteLegend";
import { RouteVariantsEditor } from "./RouteVariantsEditor";
import { MapActionIcon } from "./MapActionIcon";
import { markerKinds } from "./marker-kinds";
import { MarkerKindPicker } from "./MarkerKindPicker";
import { StravaSegmentLinkEditor } from "./StravaSegmentLinkEditor";
import { isUnpavedSurfaceFact, surfaceLabel, SurfaceAnalysisEditor } from "./SurfaceAnalysisEditor";
import { errorMessage } from "../error-message";
import {savedSurfaceFacts} from "../../surfaces";
import {editor, geocoder, draftStore, surfaceAnalysisAvailable, createRoutingProvider as retkiRouter, createEnrichmentProvider as retkiEnricher} from "../../host";

const markerAssets = new MarkerAssetRegistry();
const mapContributions = new MapGlContributionRegistry();
const defaultContextActions = new RouteContextActionRegistry();
const VARIANT_COLORS = ["#2563eb", "#f97316", "#8b5cf6", "#059669", "#e11d48"];
type BranchDraft = Readonly<{
  sourceVariantId: string;
  startWaypointId: string;
  via: readonly Coordinate[];
  status: "drawing" | "routing";
  error?: string;
}>;

export function EditorPlayground({
  experience = "builder",
  contextActions = defaultContextActions,
  createRenderer,
  createRoutingProvider,
  createEnrichmentProvider,
  panelHeader,
  panelFooter,
  panelActions,
  mapTools,
}: Readonly<{
  panelHeader?: ReactNode;
  panelFooter?: ReactNode;
  panelActions?: ReactNode;
  mapTools?: ReactNode;
  experience?: "builder" | "integration-lab";
  contextActions?: RouteContextActionRegistry;
  createRenderer?: (dependencies: Readonly<{
    assets: MarkerAssetRegistry;
    contributions: MapGlContributionRegistry;
    markerKinds: typeof markerKinds;
  }>) => RouteRenderer;
  createRoutingProvider?: () => RoutingProvider;
  createEnrichmentProvider?: () => RouteEnrichmentProvider;
}>) {
  const integrationLab = experience === "integration-lab";
  const route = useRouteEditor(editor);
  const [routingProvider, setRoutingProvider] = useState<RoutingProvider>(() => (
    createRoutingProvider?.() ?? retkiRouter()
  ));
  const [enrichmentProvider] = useState<RouteEnrichmentProvider>(() => (
    createEnrichmentProvider?.() ?? retkiEnricher()
  ));
  const [routingPreferences, setRoutingPreferences] = useState<RoutingPreferences>({ alternatives: 2 });
  const planner = useMemo(() => { const planner = new RoutePlanner(editor, routingProvider, {
    ...routingPreferences,
    routingOptions: routingPreferences.options,
    debounceMs: 100,
  }); if (editor.document.segments.length) planner.acceptCurrentGeometry(); return planner; }, [routingPreferences, routingProvider]);
  useEditorHistoryShortcuts(editor);
  const [name, setName] = useState(route.name);
  const [workspaceMode, setWorkspaceMode] = useState<"build" | "customize">("build");
  const [selectedSectionId, setSelectedSectionId] = useState<string>();
  const [sectionEditScope, setSectionEditScope] = useState<"active" | "linked">("active");
  const [sectionStart, setSectionStart] = useState<RouteAnchor>();
  const [sectionVariantScope, setSectionVariantScope] = useState<"active" | "all">("active");
  const [annotationTypeId, setAnnotationTypeId] = useState<string>();
  const [drawAnnotationTypeId, setDrawAnnotationTypeId] = useState<string>();
  const pendingDrawSection = useRef<{
    startWaypointId: string;
    endWaypointId: string;
    annotationTypeId: string;
    routingStarted: boolean;
    variantScope?: "all";
  } | undefined>(undefined);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [importError, setImportError] = useState<string>();
  const routeMap = useRef<RouteMapHandle>(null);
  const [renderer, setRenderer] = useState<RouteRenderer>(() => (
    createRenderer!({ assets: markerAssets, contributions: mapContributions, markerKinds })
  ));
  const [rendererError, setRendererError] = useState<string>();
  const [waypointsVisible, setWaypointsVisible] = useState(true);
  const [drawingMode, setDrawingMode] = useState<"manual" | "routed">("routed");
  const [compareVariants, setCompareVariants] = useState(false);
  const [surfaceFacts, setSurfaceFacts] = useState<readonly RouteSpanFact[]>();
  const [surfaceVisible, setSurfaceVisible] = useState(true);
  const [surfaceStatus, setSurfaceStatus] = useState<"idle" | "running">("idle");
  const [surfaceError, setSurfaceError] = useState<string>();
  const surfaceRequest = useRef<AbortController | undefined>(undefined);
  const pendingWaypointAddition = useRef<Readonly<{
    waypointId: string;
    coordinate: Coordinate;
  }> | undefined>(undefined);
  const [failedConnection, setFailedConnection] = useState<Readonly<{
    coordinate: Coordinate;
    message: string;
  }>>();
  const [branchSourceVariantId, setBranchSourceVariantId] = useState<string>();
  const [branchDraft, setBranchDraft] = useState<BranchDraft>();
  const branchRequest = useRef<AbortController | undefined>(undefined);
  const [routeAction, setRouteAction] = useState<Readonly<{
    target: RouteRendererTarget;
    coordinate: Coordinate;
    screenPoint: RendererScreenPoint;
  }>>();
  const plannerState = useRoutePlanner(planner);
  const draftStatus = useRouteDraft(editor, draftStore);
  const selectedSection = route.sections.find(({ id }) => id === selectedSectionId);
  const selectedSectionType = route.annotationTypes.find(({ id }) => (
    id === selectedSection?.annotationTypeId
  ));
  const distanceKilometers = routeDistanceMeters(route) / 1_000;
  const elevation = routeElevationMetrics(route);
  const hasManualGeometry = route.segments.some(({ source }) => source?.providerId === "manual");
  const connectedWaypointIds = new Set(route.segments.flatMap(({ startWaypointId, endWaypointId }) => (
    [startWaypointId, endWaypointId]
  )));
  const unroutedWaypoints = route.waypoints.filter((waypoint, index) => (
    index > 0 && !connectedWaypointIds.has(waypoint.id)
  ));
  const routeActionTarget = routeAction?.target;
  const branchSourceIndex = route.variants?.findIndex(({ id }) => id === branchSourceVariantId) ?? -1;
  const stage = branchDraft
    ? {
        title: branchDraft.status === "routing" ? "Routing alternate path" : "Drawing alternate path",
        instruction: branchDraft.status === "routing"
          ? "Wait for the branch to finish before editing the route."
          : "Click open map for shaping points, then click the route where this option rejoins.",
      }
    : branchSourceVariantId
      ? {
          title: "Choose where the alternate starts",
          instruction: `Creating ${String.fromCharCode(65 + (route.variants?.length ?? 0))} from ${String.fromCharCode(65 + branchSourceIndex)}. Click the route where this option splits.`,
        }
      : routeStage(route, plannerState.status, sectionStart !== undefined, drawingMode);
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
    const surfaces = surfaceVisible
      ? (surfaceFacts ?? []).filter(isUnpavedSurfaceFact).flatMap((fact) => {
          const geometry = routeSpanGeometry(route, fact);
          const appearance = surfaceAppearance(String(fact.value));
          return geometry ? [{
            id: `surface:${fact.id}`,
            geometry,
            interactive: false,
            placement: "above-route" as const,
            color: appearance.color,
            decoration: appearance.decoration,
            decorationColor: appearance.decorationColor,
            opacity: 1,
            width: 3,
          }] : [];
        })
      : [];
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
  useEffect(() => setSectionEditScope("active"), [selectedSectionId]);
  useEffect(() => () => planner.destroy(), [planner]);
  useEffect(() => () => branchRequest.current?.abort(), []);
  useEffect(() => {
    surfaceRequest.current?.abort();
    setSurfaceFacts(savedSurfaceFacts(route));
    setSurfaceError(undefined);
    setSurfaceStatus("idle");
  }, [enrichmentProvider, hasManualGeometry, plannerState.status, route.segments]);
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
  useEffect(() => {
    if (branchDraft && route.activeVariantId !== branchDraft.sourceVariantId) {
      branchRequest.current?.abort();
      setBranchDraft(undefined);
    }
  }, [branchDraft, route.activeVariantId]);
  useEffect(() => {
    if (branchSourceVariantId && route.activeVariantId !== branchSourceVariantId) {
      setBranchSourceVariantId(undefined);
    }
  }, [branchSourceVariantId, route.activeVariantId]);
  useEffect(() => {
    const pending = pendingDrawSection.current;
    if (!pending) return;
    if (plannerState.status === "routing") {
      pending.routingStarted = true;
      return;
    }
    if (plannerState.status === "error" && pending.routingStarted) {
      pendingDrawSection.current = undefined;
      return;
    }
    if (plannerState.status !== "success" || !pending.routingStarted) return;
    const segment = route.segments.find(({ startWaypointId, endWaypointId }) => (
      startWaypointId === pending.startWaypointId && endWaypointId === pending.endWaypointId
    ));
    pendingDrawSection.current = undefined;
    if (!segment) return;
    const annotationType = route.annotationTypes.find(({ id }) => id === pending.annotationTypeId);
    editor.execute({
      type: "section.add",
      segmentId: segment.id,
      annotationTypeId: pending.annotationTypeId,
      ...(annotationType ? { name: annotationType.label } : {}),
      style: { width: 6 },
      ...(pending.variantScope ? { variantScope: pending.variantScope } : {}),
    });
  }, [plannerState.status, route.annotationTypes, route.segments]);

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
    if (!surfaceAnalysisAvailable && !createEnrichmentProvider) return;
    surfaceRequest.current?.abort();
    const request = new AbortController();
    surfaceRequest.current = request;
    setSurfaceStatus("running");
    setSurfaceError(undefined);
    try {
      const result = await enrichmentProvider.enrich(route, { signal: request.signal });
      if (request.signal.aborted) return;
      setSurfaceFacts(result.facts.filter((fact): fact is RouteSpanFact => (
        fact.kind === "span" && fact.category === "surface"
      )));
    } catch (cause) {
      if (!request.signal.aborted) setSurfaceError(errorMessage(cause));
    } finally {
      if (surfaceRequest.current === request) {
        surfaceRequest.current = undefined;
        setSurfaceStatus("idle");
      }
    }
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
    if (start && end && drawAnnotationTypeId) {
      pendingDrawSection.current = {
        startWaypointId: start.id,
        endWaypointId: end.id,
        annotationTypeId: drawAnnotationTypeId,
        routingStarted: false,
        ...(sectionVariantScope === "all" ? { variantScope: "all" as const } : {}),
      };
    }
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
    if (drawAnnotationTypeId) {
      const annotationType = document.annotationTypes.find(({ id }) => id === drawAnnotationTypeId);
      editor.execute({
        type: "section.add",
        segmentId: segment.id,
        annotationTypeId: drawAnnotationTypeId,
        ...(annotationType ? { name: annotationType.label } : {}),
        style: { width: 6 },
        ...(sectionVariantScope === "all" ? { variantScope: "all" } : {}),
      });
    }
  }

  function toggleLoop() {
    if (route.closed) {
      editor.execute({ type: "route.openLoop" });
      return;
    }
    const start = route.waypoints.at(-1);
    const end = route.waypoints[0];
    editor.execute({ type: "route.closeLoop" });
    if (start && end && drawAnnotationTypeId) {
      pendingDrawSection.current = {
        startWaypointId: start.id,
        endWaypointId: end.id,
        annotationTypeId: drawAnnotationTypeId,
        routingStarted: false,
        ...(sectionVariantScope === "all" ? { variantScope: "all" as const } : {}),
      };
    }
  }

  function moveWaypoint(waypointId: string, coordinate: Coordinate) {
    editor.execute({ type: "waypoint.move", waypointId, coordinate });
  }

  function applyRouteAction(
    segmentId: string,
    coordinate: Coordinate,
    action: "marker" | "section" | "waypoint" = "waypoint",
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
    if (action === "section") {
      applySectionAnchor(anchor);
      return;
    }
    editor.execute({
      type: "waypoint.insert",
      segmentId,
      coordinate,
      name: `Waypoint ${route.waypoints.length + 1}`,
    });
  }

  function applySectionAnchor(anchor: RouteAnchor) {
    if (!sectionStart) {
      setSectionStart(anchor);
      return;
    }
    const document = editor.execute({
      type: "section.addRange",
      start: sectionStart,
      end: anchor,
      ...(annotationTypeId ? { annotationTypeId } : {}),
      name: `Section ${route.sections.length + 1}`,
      style: annotationTypeId ? { width: 6 } : { color: "#f97316", width: 6 },
      ...(sectionVariantScope === "all" ? { variantScope: "all" } : {}),
    });
    setSelectedSectionId(document.sections.at(-1)?.id);
    setSectionStart(undefined);
  }

  function removeWaypoint(waypointId: string) {
    editor.execute({ type: "waypoint.remove", waypointId });
  }

  function startBranch(startWaypointId: string) {
    let document = editor.document;
    if (!document.activeVariantId) {
      document = editor.execute({
        type: "variant.add",
        name: "A · Base route",
        color: VARIANT_COLORS[0],
      });
    }
    const sourceVariantId = branchSourceVariantId ?? document.activeVariantId;
    if (!sourceVariantId) return;
    setWaypointsVisible(true);
    setBranchSourceVariantId(undefined);
    setBranchDraft({
      sourceVariantId,
      startWaypointId,
      via: [],
      status: "drawing",
    });
    setRouteAction(undefined);
  }

  function startBranchFromSegment(segmentId: string, coordinate: Coordinate) {
    const existingIds = new Set(editor.document.waypoints.map(({ id }) => id));
    const document = editor.execute({
      type: "waypoint.insert",
      segmentId,
      coordinate,
      name: `Waypoint ${editor.document.waypoints.length + 1}`,
    });
    const inserted = document.waypoints.find(({ id }) => !existingIds.has(id));
    if (inserted) startBranch(inserted.id);
  }

  function finishBranchAtSegment(segmentId: string, coordinate: Coordinate) {
    const draft = branchDraft;
    if (!draft || draft.status === "routing") return;
    const document = editor.document;
    const startIndex = document.waypoints.findIndex(({ id }) => id === draft.startWaypointId);
    const segmentIndex = document.segments.findIndex(({ id }) => id === segmentId);
    if (startIndex === -1 || segmentIndex < startIndex) {
      setBranchDraft({ ...draft, error: "Choose a rejoin point later in the route." });
      setRouteAction(undefined);
      return;
    }
    const existingIds = new Set(document.waypoints.map(({ id }) => id));
    const updated = editor.execute({
      type: "waypoint.insert",
      segmentId,
      coordinate,
      name: `Waypoint ${document.waypoints.length + 1}`,
    });
    const inserted = updated.waypoints.find(({ id }) => !existingIds.has(id));
    if (inserted) void finishBranch(inserted.id);
  }

  async function finishBranch(endWaypointId: string) {
    const draft = branchDraft;
    const document = editor.document;
    if (!draft || draft.status === "routing" || document.activeVariantId !== draft.sourceVariantId) {
      return;
    }
    const startIndex = document.waypoints.findIndex(({ id }) => id === draft.startWaypointId);
    const endIndex = document.waypoints.findIndex(({ id }) => id === endWaypointId);
    if (startIndex === -1 || endIndex <= startIndex) {
      setBranchDraft({ ...draft, error: "Choose a waypoint later in the route." });
      setRouteAction(undefined);
      return;
    }
    const start = document.waypoints[startIndex];
    const end = document.waypoints[endIndex];
    if (!start || !end) return;

    branchRequest.current?.abort();
    const request = new AbortController();
    branchRequest.current = request;
    setBranchDraft({ ...draft, status: "routing", error: undefined });
    setRouteAction(undefined);
    try {
      const result = await routingProvider.route({
        waypoints: [start.coordinate, ...draft.via, end.coordinate],
      }, { signal: request.signal });
      if (request.signal.aborted) return;
      const candidate = result.routes[0];
      if (!candidate) throw new Error(`${routingProvider.id} returned no branch route.`);
      const variants = document.variants ?? [];
      const label = String.fromCharCode(65 + variants.length);
      editor.execute({
        type: "variant.branch.add",
        sourceVariantId: draft.sourceVariantId,
        name: `${label} · Alternate path`,
        color: VARIANT_COLORS[variants.length % VARIANT_COLORS.length],
        startWaypointId: draft.startWaypointId,
        endWaypointId,
        via: draft.via,
        legs: candidate.legs,
        providerId: routingProvider.id,
      });
      setBranchDraft(undefined);
    } catch (error) {
      if (request.signal.aborted) return;
      setBranchDraft({
        ...draft,
        status: "drawing",
        error: errorMessage(error),
      });
    } finally {
      if (branchRequest.current === request) branchRequest.current = undefined;
    }
  }

  async function importGpx(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("Choose a GPX file smaller than 5 MiB.");
      editor.replaceDocument(importGpxRoute(await file.text(), { id: route.id }));
      setSelectedSectionId(undefined);
      setSectionStart(undefined);
      setImportError(undefined);
    } catch (error) {
      setImportError(errorMessage(error, "GPX import failed."));
    } finally {
      event.target.value = "";
    }
  }

  function exportGpx() {
    const url = URL.createObjectURL(new Blob([exportGpxRoute(route)], {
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
      const actions: RouteContextAction[] = [];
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
            id: "section.toggle",
            label: sectionStart ? "Finish section here" : "Start section here",
            group: "annotations",
            icon: "section",
            run: () => applySectionAnchor(anchor),
          }, {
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
    if (target.kind === "section") return [{
      id: "section.edit",
      label: "Edit section",
      group: "section",
      icon: "section.edit",
      run: () => setSelectedSectionId(target.sectionId),
    }, {
      id: "section.remove",
      label: "Remove section",
      group: "danger",
      icon: "delete",
      tone: "danger",
      run: () => {
        editor.execute({ type: "section.remove", sectionId: target.sectionId });
        setSelectedSectionId(undefined);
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
        id: "section.toggle",
        label: sectionStart ? "Finish section" : "Start section",
        group: "annotations",
        icon: "section",
        run: () => applyRouteAction(target.segmentId, routeAction.coordinate, "section"),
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
      {sectionStart && (
        <p className="notice" role="status">
          Select the end of the section.{" "}
          <button type="button" onClick={() => setSectionStart(undefined)}>Cancel</button>
        </p>
      )}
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
          <button type="button" onClick={() => {
            branchRequest.current?.abort();
            setBranchDraft(undefined);
          }}>Cancel branch</button>
        </p>
      )}
      {branchSourceVariantId && !branchDraft && (
        <p className="notice" role="status">
          Click the route where the alternate should begin.{" "}
          <button type="button" onClick={() => setBranchSourceVariantId(undefined)}>Cancel</button>
        </p>
      )}

      <div className="editor-layout">
        <div className="route-map-shell">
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
                  {String.fromCharCode(65 + index)}
                </button>
              ))}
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
              if (branchSourceVariantId) return;
              if (!route.geometryLocked) {
                if (drawingMode === "manual") addManualWaypointAt(coordinate);
                else addWaypointAt(coordinate);
              }
            }}
            onRendererError={(error) => setRendererError(error.message)}
            onTargetActivate={(target, coordinate, screenPoint, trigger) => {
              if (sectionStart && trigger === "primary" && target.kind === "segment") {
                applyRouteAction(target.segmentId, coordinate, "section");
                setRouteAction(undefined);
                return;
              }
              if (branchSourceVariantId && trigger === "primary") {
                if (target.kind === "waypoint") {
                  startBranch(target.waypointId);
                  return;
                }
                if (target.kind === "segment") {
                  startBranchFromSegment(target.segmentId, coordinate);
                  return;
                }
              }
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
              if (branchDraft || branchSourceVariantId) return;
              applyRouteAction(segmentId, coordinate);
            }}
            onWaypointMove={(waypointId, coordinate) => {
              if (!branchDraft && !branchSourceVariantId && !route.geometryLocked) {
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
              style={{
                left: `clamp(8px, ${routeAction.screenPoint.x}px, calc(100% - 220px))`,
                top: `clamp(8px, ${routeAction.screenPoint.y}px, calc(100% - 260px))`,
              }}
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
              {routeActionTarget?.kind === "section" && (
                <>
                  <label>
                    Label
                    <input
                      key={routeActionTarget.sectionId}
                      defaultValue={route.sections.find(({ id }) => id === routeActionTarget.sectionId)?.name ?? ""}
                      onBlur={(event) => editor.execute({
                        type: "section.update",
                        sectionId: routeActionTarget.sectionId,
                        name: event.target.value.trim() || null,
                      })}
                    />
                  </label>
                  <label>
                    Type
                    <select
                      value={route.sections.find(({ id }) => id === routeActionTarget.sectionId)?.annotationTypeId ?? ""}
                      onChange={(event) => editor.execute({
                        type: "section.update",
                        sectionId: routeActionTarget.sectionId,
                        annotationTypeId: event.target.value || null,
                      })}
                    >
                      <option value="">No type</option>
                      {route.annotationTypes.map((annotationType) => (
                        <option key={annotationType.id} value={annotationType.id}>{annotationType.label}</option>
                      ))}
                    </select>
                  </label>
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
          {!integrationLab && <LocationSearch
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
              <div><dt>Climbing</dt><dd>{elevation ? `${Math.round(elevation.gainMeters)} m` : "—"}</dd></div>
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
                  setSelectedSectionId(undefined);
                  setBranchSourceVariantId(undefined);
                  setBranchDraft(undefined);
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
          {!integrationLab && <nav className="workspace-mode" aria-label="Workspace view">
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
              onClick={() => setWorkspaceMode("customize")}
            >
              Customize
            </button>
          </nav>}


          {rendererError && <p className="notice is-error" role="alert">Map rendering failed: {rendererError}</p>}
          {!integrationLab && workspaceMode === "build" && (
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
              <RouteVariantsEditor
                editor={editor}
                route={route}
                compare={compareVariants}
                onCompareChange={setCompareVariants}
                onCustomize={() => setWorkspaceMode("customize")}
                assets={markerAssets}
              />
              {!route.geometryLocked && route.annotationTypes.length > 0 && (
                <details className="control-group">
                  <summary>
                    Automatic sections
                    <small>{drawAnnotationTypeId === undefined ? "Off" : "On"}</small>
                  </summary>
                  <div className="control-body">
                    <p className="control-hint">
                      Optionally turn every new route leg into a section as you extend the route.
                    </p>
                    <label>
                      New route legs
                      <select
                        value={drawAnnotationTypeId ?? ""}
                        onChange={(event) => setDrawAnnotationTypeId(event.target.value || undefined)}
                      >
                        <option value="">Do not create a section</option>
                        {route.annotationTypes.map((annotationType) => (
                          <option key={annotationType.id} value={annotationType.id}>
                            Mark as {annotationType.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    {drawAnnotationTypeId && (route.variants?.length ?? 0) > 1 && (
                      <label>
                        Add each new section to
                        <select
                          value={sectionVariantScope}
                          onChange={(event) => setSectionVariantScope(event.target.value as "active" | "all")}
                        >
                          <option value="active">Current route only</option>
                          <option value="all">Every route variant</option>
                        </select>
                      </label>
                    )}
                  </div>
                </details>
              )}
            </>
          )}
          {!integrationLab && workspaceMode === "customize" && (
            <>
              <RouteStyleEditor editor={editor} route={route} assets={markerAssets} />
              <AnnotationTypesEditor
                editor={editor}
                route={route}
                selectedId={annotationTypeId}
                onSelect={setAnnotationTypeId}
              />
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

          {!integrationLab && workspaceMode === "customize" && selectedSection && (
            <section className="control-card" aria-labelledby="section-editor-heading">
              <h3 id="section-editor-heading">Selected section</h3>
              {(route.variants?.filter((variant) => (
                variant.id === route.activeVariantId
                  ? route.sections.some(({ id }) => id === selectedSection.id)
                  : variant.sections?.some(({ id }) => id === selectedSection.id)
              )).length ?? 0) > 1 && (
                <label>
                  Apply edits to
                  <select
                    value={sectionEditScope}
                    onChange={(event) => setSectionEditScope(event.target.value as "active" | "linked")}
                  >
                    <option value="active">This route only</option>
                    <option value="linked">All routes using this section</option>
                  </select>
                </label>
              )}
              {(route.variants?.length ?? 0) > 1 && (
                <fieldset className="section-route-scope">
                  <legend>Applies to routes</legend>
                  {route.variants?.map((variant) => {
                    const applied = variant.id === route.activeVariantId
                      ? route.sections.some(({ id }) => id === selectedSection.id)
                      : variant.sections?.some(({ id }) => id === selectedSection.id) === true;
                    return (
                      <label key={variant.id}>
                        <input
                          type="checkbox"
                          checked={applied}
                          onChange={(event) => {
                            const selectedVariantIds = route.variants
                              ?.filter((candidate) => (
                                candidate.id === route.activeVariantId
                                  ? route.sections.some(({ id }) => id === selectedSection.id)
                                  : candidate.sections?.some(({ id }) => id === selectedSection.id)
                              ))
                              .map(({ id }) => id) ?? [];
                            const nextVariantIds = event.target.checked
                              ? [...new Set([...selectedVariantIds, variant.id])]
                              : selectedVariantIds.filter((id) => id !== variant.id);
                            editor.execute({
                              type: "section.variants.set",
                              sectionId: selectedSection.id,
                              variantIds: nextVariantIds,
                            });
                            if (variant.id === route.activeVariantId && !event.target.checked) {
                              setSelectedSectionId(undefined);
                            }
                          }}
                        />
                        <span
                          className="variant-swatch"
                          style={{ background: variant.color ?? "#64748b" }}
                        />
                        {variant.name}
                      </label>
                    );
                  })}
                </fieldset>
              )}
              <label>
                Section name
                <input
                  key={`${selectedSection.id}:${selectedSection.name}`}
                  defaultValue={selectedSection.name ?? ""}
                  onBlur={(event) => editor.execute({
                    type: "section.update",
                    sectionId: selectedSection.id,
                    applyTo: sectionEditScope,
                    name: event.target.value.trim() || null,
                  })}
                />
              </label>
              <label>
                Section type
                <select
                  value={selectedSection.annotationTypeId ?? ""}
                  onChange={(event) => editor.execute({
                    type: "section.update",
                    sectionId: selectedSection.id,
                    applyTo: sectionEditScope,
                    annotationTypeId: event.target.value || null,
                  })}
                >
                  <option value="">No type</option>
                  {route.annotationTypes.map((annotationType) => (
                    <option key={annotationType.id} value={annotationType.id}>
                      {annotationType.label}
                    </option>
                  ))}
                </select>
              </label>
              <StravaSegmentLinkEditor
                references={selectedSection.externalReferences ?? []}
                onChange={(externalReferences) => editor.execute({
                  type: "section.update",
                  sectionId: selectedSection.id,
                  applyTo: sectionEditScope,
                  externalReferences,
                })}
              />
              <label>
                Section color
                <ColorPicker aria-label="Section color"
                  value={selectedSection.style?.color ?? selectedSectionType?.color ?? route.style.color ?? "#2563eb"}
                  onChange={(color, historyGroup) => editor.execute({
                    type: "section.update",
                    sectionId: selectedSection.id,
                    applyTo: sectionEditScope,
                    style: { color },
                  }, {
                    historyGroup,
                  })}
                />
              </label>
              <label>
                Section width
                <input
                  type="range"
                  min="2"
                  max="18"
                  step="1"
                  value={selectedSection.style?.width ?? 6}
                  onChange={(event) => editor.execute({
                    type: "section.update",
                    sectionId: selectedSection.id,
                    applyTo: sectionEditScope,
                    style: { width: event.target.valueAsNumber },
                  })}
                />
              </label>
              <label>
                Section opacity
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={selectedSection.style?.opacity ?? 1}
                  onChange={(event) => editor.execute({
                    type: "section.update",
                    sectionId: selectedSection.id,
                    applyTo: sectionEditScope,
                    style: { opacity: event.target.valueAsNumber },
                  })}
                />
              </label>
              <DeleteButton label="Remove section"
                onClick={() => {
                  editor.execute({ type: "section.remove", sectionId: selectedSection.id });
                  setSelectedSectionId(undefined);
                }}
              />
            </section>
          )}

          {!integrationLab && workspaceMode === "customize" && route.sections.length > 0 && (
            <section className="control-card" aria-labelledby="sections-heading">
              <h3 id="sections-heading">Sections</h3>
              <ul>
                {route.sections.map((section, index) => (
                  <li key={section.id}>
                    <button
                      type="button"
                      aria-pressed={section.id === selectedSectionId}
                      onClick={() => setSelectedSectionId(section.id)}
                    >
                      {section.name || `Section ${index + 1}`}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!integrationLab && workspaceMode === "customize" && (
            <>
              <MarkersEditor editor={editor} route={route} kinds={markerKinds} />
              <SurfaceAnalysisEditor
                available={surfaceAnalysisAvailable || createEnrichmentProvider !== undefined}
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
                  <button type="button" disabled={route.segments.length === 0} onClick={exportGpx}>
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

          {integrationLab && (
            <>
              <details className="control-group">
                <summary>Waypoint diagnostics <small>{route.waypoints.length}</small></summary>
                <ol className="waypoint-list control-body">
            {route.waypoints.map((waypoint, index) => {
              const outgoingSegment = route.segments.find(({ startWaypointId }) => (
                startWaypointId === waypoint.id
              ));
              return <li key={waypoint.id}>
                {waypoint.name}: {waypoint.coordinate.latitude.toFixed(4)}, {waypoint.coordinate.longitude.toFixed(4)}
                {" "}
                <button
                  type="button"
                  disabled={route.geometryLocked || index === 0}
                  onClick={() => editor.execute({
                    type: "waypoint.reorder",
                    waypointId: waypoint.id,
                    toIndex: index - 1,
                  })}
                >
                  Up
                </button>
                <button
                  type="button"
                  disabled={route.geometryLocked || index === route.waypoints.length - 1}
                  onClick={() => editor.execute({
                    type: "waypoint.reorder",
                    waypointId: waypoint.id,
                    toIndex: index + 1,
                  })}
                >
                  Down
                </button>
                {outgoingSegment && (
                  <button
                    type="button"
                    disabled={plannerState.status === "routing"}
                    onClick={() => void planner.recalculateSegment(outgoingSegment.id)}
                  >
                    Route again
                  </button>
                )}
                <DeleteButton label="Remove waypoint" disabled={route.geometryLocked} onClick={() => removeWaypoint(waypoint.id)} />
              </li>
            })}
                </ol>
              </details>

              <details className="control-group route-document">
                <summary>Route document</summary>
                <pre>{JSON.stringify(route, null, 2)}</pre>
              </details>
            </>
          )}
          {panelFooter && <section className="retki-route-save" aria-label="Route review and preferences">
            {panelFooter}
          </section>}
          </div>
          {panelActions && <footer className="editor-panel__actions" aria-label="Save route">{panelActions}</footer>}
        </aside>
      </div>
    </section>
  );
}

function routeSpanGeometry(route: RouteDocument, fact: RouteSpanFact) {
  const startIndex = route.segments.findIndex(({ id }) => id === fact.start.segmentId);
  const endIndex = route.segments.findIndex(({ id }) => id === fact.end.segmentId);
  if (startIndex === -1 || endIndex < startIndex) return undefined;

  const coordinates: Coordinate[] = [];
  for (let index = startIndex; index <= endIndex; index += 1) {
    const segment = route.segments[index];
    if (!segment) continue;
    const geometry = sliceLine(
      segment.geometry,
      index === startIndex ? fact.start.offset : 0,
      index === endIndex ? fact.end.offset : 1,
    );
    for (const coordinate of geometry.coordinates) {
      const previous = coordinates.at(-1);
      if (
        previous?.latitude !== coordinate.latitude
        || previous.longitude !== coordinate.longitude
      ) coordinates.push(coordinate);
    }
  }
  return coordinates.length < 2 ? undefined : { type: "LineString" as const, coordinates };
}

function surfaceLegendEntries(facts: readonly RouteSpanFact[]) {
  return [...new Set(facts.filter(isUnpavedSurfaceFact).map(({ value }) => String(value)))].map((value) => {
    const appearance = surfaceAppearance(value);
    return {
      id: `surface:${value}`,
      label: `${surfaceLabel(value)} surface`,
      color: appearance.color,
      decoration: appearance.decoration,
    };
  });
}

function surfaceStatusText(facts: readonly RouteSpanFact[]) {
  const unpaved = facts.filter(isUnpavedSurfaceFact).length;
  return unpaved === 0
    ? "Surfaces checked · no mapped gravel"
    : `Surfaces checked · ${unpaved} unpaved ${unpaved === 1 ? "span" : "spans"}`;
}

function surfaceAppearance(value: string) {
  const dotted = "dotted" as const;
  switch (value) {
    case "paved_smooth": return { color: "#0d9488", decorationColor: "#134e4a" };
    case "paved": return { color: "#2563eb", decorationColor: "#1e3a8a" };
    case "paved_rough": return { color: "#7c3aed", decorationColor: "#3b0764" };
    case "gravel": return { color: "#f59e0b", decorationColor: "#451a03", decoration: dotted };
    case "compacted": return { color: "#eab308", decorationColor: "#422006", decoration: dotted };
    case "dirt": return { color: "#b45309", decorationColor: "#fffbeb", decoration: dotted };
    case "path": return { color: "#a855f7", decorationColor: "#faf5ff", decoration: dotted };
    case "impassable": return { color: "#dc2626", decorationColor: "#fff7ed", decoration: dotted };
    default: return { color: "#64748b", decorationColor: "#0f172a", decoration: "dashed" as const };
  }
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
  sectionStarted: boolean,
  drawingMode: "manual" | "routed",
) {
  if (plannerStatus === "routing") {
    return { title: "Finding the best route…", instruction: "Editing is paused until routing finishes." };
  }
  if (sectionStarted) {
    return { title: "Finish the section", instruction: "Click the route where this section ends." };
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
