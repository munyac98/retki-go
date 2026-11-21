import {copiedVariantName} from "../../variant-name";
import {useEffect, useRef, useState} from 'react';
import type {Coordinate, RouteDocument, RouteEditor, RoutingProvider} from '@the-mapper/engine';
import {errorMessage} from '../error-message';
export const VARIANT_COLORS = ["#2563eb", "#f97316", "#8b5cf6", "#059669", "#e11d48"];
type BranchDraft = Readonly<{
  sourceVariantId: string;
  startWaypointId: string;
  via: readonly Coordinate[];
  status: "drawing" | "routing";
  error?: string;
}>;

/** Owns branch lifecycle, including cancellation when switching routes or unmounting. */
export function useRouteBranch({editor, route, routingProvider, onStart, onMenuClose}: Readonly<{
 editor: RouteEditor; route: RouteDocument; routingProvider: RoutingProvider;
 onStart(): void; onMenuClose(): void;
}>) {
 const [branchDraft, setBranchDraft] = useState<BranchDraft>();
 const branchRequest = useRef<AbortController | undefined>(undefined);
 useEffect(() => () => branchRequest.current?.abort(), []);
  useEffect(() => {
    if (branchDraft && route.activeVariantId !== branchDraft.sourceVariantId) {
      branchRequest.current?.abort();
      setBranchDraft(undefined);
    }
  }, [branchDraft, route.activeVariantId]);
  function startBranch(startWaypointId: string) {
    let document = editor.document;
    if (!document.activeVariantId) {
      document = editor.execute({
        type: "variant.add",
        name: editor.document.name.trim() || 'Main route',
        color: VARIANT_COLORS[0],
      });
    }
    const sourceVariantId = document.activeVariantId;
    if (!sourceVariantId) return;
    onStart();
    setBranchDraft({
      sourceVariantId,
      startWaypointId,
      via: [],
      status: "drawing",
    });
    onMenuClose();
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
      onMenuClose();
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
      onMenuClose();
      return;
    }
    const start = document.waypoints[startIndex];
    const end = document.waypoints[endIndex];
    if (!start || !end) return;

    branchRequest.current?.abort();
    const request = new AbortController();
    branchRequest.current = request;
    setBranchDraft({ ...draft, status: "routing", error: undefined });
    onMenuClose();
    try {
      const result = await routingProvider.route({
        waypoints: [start.coordinate, ...draft.via, end.coordinate],
      }, { signal: request.signal });
      if (request.signal.aborted) return;
      const candidate = result.routes[0];
      if (!candidate) throw new Error(`${routingProvider.id} returned no branch route.`);
      const variants = document.variants ?? [];
      editor.execute({
        type: "variant.branch.add",
        sourceVariantId: draft.sourceVariantId,
        name: copiedVariantName("Alternate path", variants),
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

 function cancelBranch() {branchRequest.current?.abort();setBranchDraft(undefined);}
 return {branchDraft,setBranchDraft,startBranch,startBranchFromSegment,finishBranchAtSegment,finishBranch,cancelBranch};
}
