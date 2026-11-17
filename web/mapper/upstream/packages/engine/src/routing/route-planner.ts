import type { RouteEditorCommand } from "../editor/command.js";
import type { LineStringGeometry, RouteSegment, Waypoint } from "../document/geometry.js";
import type { RouteDocument } from "../document/route-document.js";
import type { RouteEditor, RouteEditorChange } from "../editor/route-editor.js";
import type {
  RouteCandidate,
  RouteLeg,
  RoutingProvider,
  RoutingRequest,
  RoutingResult,
} from "./provider.js";
import {
  MemoryRoutingResultCache,
  routingResultCacheKey,
  type RoutingResultCache,
} from "./result-cache.js";

export type RouteAlternativeSummary = Readonly<{
  index: number;
  geometry: LineStringGeometry;
  distanceMeters?: number;
  durationSeconds?: number;
  climbingMeters?: number;
}>;

export type PendingRouteLeg = Readonly<{
  startWaypointId: string;
  endWaypointId: string;
  geometry: LineStringGeometry;
}>;

export type RoutePlannerState =
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "routing"; pendingLegs: readonly PendingRouteLeg[] }>
  | Readonly<{
    status: "success";
    providerId: string;
    routeCount: number;
    selectedIndex: number;
    alternatives: readonly RouteAlternativeSummary[];
  }>
  | Readonly<{ status: "error"; error: Error }>;

export type RoutePlannerOptions = Readonly<{
  createId?: () => string;
  debounceMs?: number;
  profileId?: string;
  alternatives?: number;
  routingOptions?: Readonly<Record<string, unknown>>;
  resultCache?: RoutingResultCache;
}>;

export class RoutePlanner {
  #state: RoutePlannerState = { status: "idle" };
  #timer: ReturnType<typeof setTimeout> | undefined;
  #request: AbortController | undefined;
  #signature: string;
  #candidates: readonly RouteCandidate[] = [];
  #candidatePair: readonly [string, string] | undefined;
  readonly #pairSignatures = new Map<string, string>();
  readonly #listeners = new Set<(state: RoutePlannerState) => void>();
  readonly #unsubscribeEditor: () => void;
  readonly #createId: () => string;
  readonly #debounceMs: number;
  readonly #resultCache: RoutingResultCache;

  constructor(
    private readonly editor: RouteEditor,
    private readonly provider: RoutingProvider,
    private readonly options: RoutePlannerOptions = {},
  ) {
    this.#createId = options.createId ?? (() => crypto.randomUUID());
    this.#debounceMs = options.debounceMs ?? 250;
    this.#resultCache = options.resultCache ?? new MemoryRoutingResultCache();
    this.#signature = waypointSignature(editor.document);
    this.rememberDocumentPairs(editor.document);
    this.#unsubscribeEditor = editor.subscribe((document, change) => {
      if (document.geometryLocked) {
        this.cancelRouting();
        return;
      }
      if ((change.type === "history.undo" || change.type === "history.redo") && waypointSignature(document) !== this.#signature) {
        this.#signature = waypointSignature(document);
        this.#candidates = [];
        this.#candidatePair = undefined;
        this.rememberDocumentPairs(document);
        this.cancelRouting();
        if (routingWaypointPairs(document).some(([start, end]) => !segmentForPair(document, start, end))) this.schedule();
        return;
      }
      if (change.type === "document.replace") {
        this.#signature = waypointSignature(document);
        this.#candidates = [];
        this.#candidatePair = undefined;
        this.rememberDocumentPairs(document);
        this.cancelRouting();
        if (routingWaypointPairs(document).some(([start, end]) => !segmentForPair(document, start, end))) this.schedule();
        return;
      }
      const commands = change.type === "command"
        ? [change.command]
        : change.type === "commands" ? change.commands : [];
      if (commands.some((command) => (
        (command.type === "variant.add" && !!command.path)
        || command.type === "variant.select"
        || command.type === "variant.remove"
        || command.type === "variant.branch.add"
      ))) {
        this.#signature = waypointSignature(document);
        this.#candidates = [];
        this.#candidatePair = undefined;
        this.rememberDocumentPairs(document);
        this.cancelRouting();
        return;
      }
      if (shouldRecalculate(document, change, this.#signature)) {
        this.#signature = waypointSignature(document);
        this.schedule();
      }
    });
    if (!editor.document.geometryLocked && editor.document.waypoints.length >= 2) this.schedule();
  }

  get state(): RoutePlannerState {
    return this.#state;
  }

  subscribe(listener: (state: RoutePlannerState) => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  recalculate(): void {
    this.#pairSignatures.clear();
    this.schedule();
  }

  /** Route both detour legs before committing a single undoable insertion. */
  async insertWaypoint(command: Extract<RouteEditorCommand, {type: "waypoint.insert"}>, signal: AbortSignal): Promise<RouteDocument> {
    const {segmentId, coordinate} = command;
    const document = this.editor.document;
    const segment = document.segments.find(segment => segment.id === segmentId);
    const start = document.waypoints.find(point => point.id === segment?.startWaypointId);
    const end = document.waypoints.find(point => point.id === segment?.endWaypointId);
    if (!segment || !start || !end) throw new Error("The route changed. Search for stops again.");
    const request = new AbortController();
    const combined = AbortSignal.any([signal, request.signal]);
    try {
      const legs = await Promise.all([[start.coordinate, coordinate], [coordinate, end.coordinate]].map(async waypoints => {
        const result = await this.routeRequest({
          waypoints,
          ...(this.options.profileId ? { profileId: this.options.profileId } : {}),
          ...(this.options.routingOptions ? { options: this.options.routingOptions } : {}),
        }, combined);
        const candidate = result.routes.find(route => route.legs.length === 1);
        if (!candidate) throw new Error(`${this.provider.id} returned no route leg.`);
        return candidate.legs[0]!;
      }));
      combined.throwIfAborted();
      if (this.editor.document !== document) throw new Error("The route changed. Add the stop again.");
      const inserted = this.editor.execute(command);
      const waypoint = inserted.waypoints.find(point => !document.waypoints.some(previous => previous.id === point.id))!;
      this.replacePairs(inserted, new Map([
        [pairKey(start, waypoint), legs[0]!],
        [pairKey(waypoint, end), legs[1]!],
      ]));
      this.acceptCurrentGeometry();
      return this.editor.document;
    } catch (error) {
      request.abort();
      throw error;
    }
  }

  acceptCurrentGeometry(): void {
    this.#signature = waypointSignature(this.editor.document);
    this.rememberDocumentPairs(this.editor.document);
    this.#candidates = [];
    this.#candidatePair = undefined;
    this.cancelRouting();
    if (this.editor.document.segments.length > 0) this.setSuccess(0);
  }

  selectAlternative(index: number): void {
    const candidate = this.#candidates[index];
    if (!candidate) throw new RangeError(`Route alternative ${index} was not found.`);
    if (this.#candidatePair) {
      const [startId, endId] = this.#candidatePair;
      const document = this.editor.document;
      const start = document.waypoints.find(({ id }) => id === startId);
      const end = document.waypoints.find(({ id }) => id === endId);
      const leg = candidate.legs[0];
      if (!start || !end || !leg) throw new Error("The route changed before selecting an alternative.");
      this.replacePairs(document, new Map([[pairKey(start, end), leg]]));
      this.#pairSignatures.set(pairKey(start, end), pairSignature(start, end));
    } else {
      this.applyCandidate(this.editor.document, candidate);
    }
    this.setSuccess(index);
  }

  async recalculateSegment(segmentId: string): Promise<void> {
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#request?.abort();

    const document = this.editor.document;
    const segment = document.segments.find(({ id }) => id === segmentId);
    const start = document.waypoints.find(({ id }) => id === segment?.startWaypointId);
    const end = document.waypoints.find(({ id }) => id === segment?.endWaypointId);
    if (!segment || !start || !end) {
      this.setState({ status: "error", error: new Error(`Segment ${segmentId} was not found.`) });
      return;
    }

    const request = new AbortController();
    this.#request = request;
    this.setState({ status: "routing", pendingLegs: [pendingLeg(start, end)] });

    try {
      const result = await this.routeRequest({
        waypoints: [start.coordinate, end.coordinate],
        ...(this.options.profileId ? { profileId: this.options.profileId } : {}),
        ...(this.options.routingOptions ? { options: this.options.routingOptions } : {}),
      }, request.signal);
      const leg = result.routes[0]?.legs[0];
      if (!leg) throw new Error(`${this.provider.id} returned no route leg.`);
      if (request.signal.aborted || waypointSignature(this.editor.document) !== waypointSignature(document)) return;

      this.editor.execute({
        type: "segments.replace",
        segments: document.segments.map((current) => (
          current.id === segmentId ? this.createSegment(start, end, leg, current) : current
        )),
      }, { history: "ignore" });
      this.#pairSignatures.set(pairKey(start, end), pairSignature(start, end));
      this.#candidatePair = [start.id, end.id];
      this.#candidates = result.routes;
      this.setSuccess(0);
    } catch (error) {
      if (request.signal.aborted) return;
      this.setState({
        status: "error",
        error: error instanceof Error ? error : new Error(String(error)),
      });
    } finally {
      if (this.#request === request) this.#request = undefined;
    }
  }

  destroy(): void {
    this.#unsubscribeEditor();
    this.cancelRouting();
    this.#listeners.clear();
  }

  private cancelRouting(): void {
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#request?.abort();
    this.#request = undefined;
    if (this.#state.status !== "idle") this.setState({ status: "idle" });
  }

  private schedule(): void {
    if (this.#timer) clearTimeout(this.#timer);
    this.#request?.abort();
    this.#candidates = [];
    this.#candidatePair = undefined;
    this.#timer = setTimeout(() => {
      this.#timer = undefined;
      void this.route(this.editor.document);
    }, this.#debounceMs);
  }

  private async route(document: RouteDocument): Promise<void> {
    if (document.waypoints.length < 2) {
      this.#pairSignatures.clear();
      this.#candidates = [];
      this.#candidatePair = undefined;
      this.editor.execute({ type: "segments.replace", segments: [] }, { history: "ignore" });
      this.setState({ status: "idle" });
      return;
    }

    const waypointPairs = routingWaypointPairs(document);
    const dirtyPairs = waypointPairs.filter(([start, end]) => (
      this.#pairSignatures.get(pairKey(start, end)) !== pairSignature(start, end)
      || !segmentForPair(document, start, end)
    ));
    if (dirtyPairs.length === 0) {
      this.setState({
        status: "success",
        providerId: this.provider.id,
        routeCount: 1,
        selectedIndex: 0,
        alternatives: [],
      });
      return;
    }

    const request = new AbortController();
    this.#request = request;
    this.setState({
      status: "routing",
      pendingLegs: dirtyPairs.map(([start, end]) => pendingLeg(start, end)),
    });

    try {
      const initialRoute = this.#pairSignatures.size === 0 && document.segments.length === 0;
      if (initialRoute) await this.routeAll(document, request.signal);
      else await this.routePairs(document, dirtyPairs, request.signal);
    } catch (error) {
      if (request.signal.aborted) return;
      this.setState({
        status: "error",
        error: error instanceof Error ? error : new Error(String(error)),
      });
    } finally {
      if (this.#request === request) this.#request = undefined;
    }
  }

  private async routeAll(document: RouteDocument, signal: AbortSignal): Promise<void> {
    const waypointPairs = routingWaypointPairs(document);
    const result = await this.routeRequest({
      waypoints: routingWaypoints(document),
      ...(this.options.profileId ? { profileId: this.options.profileId } : {}),
      ...(this.options.alternatives ? { alternatives: this.options.alternatives } : {}),
      ...(this.options.routingOptions ? { options: this.options.routingOptions } : {}),
    }, signal);
    const candidates = result.routes.filter(({ legs }) => legs.length === waypointPairs.length);
    const candidate = candidates[0];
    if (!candidate) throw new Error(`${this.provider.id} returned an unexpected number of route legs.`);
    if (signal.aborted || waypointSignature(this.editor.document) !== waypointSignature(document)) return;
    this.#candidates = candidates;
    this.#candidatePair = undefined;
    this.applyCandidate(document, candidate);
    this.rememberRoutedPairs(document);
    this.setSuccess(0);
  }

  private async routePairs(
    document: RouteDocument,
    pairs: readonly (readonly [Waypoint, Waypoint])[],
    signal: AbortSignal,
  ): Promise<void> {
    const requestAlternatives = pairs.length === 1 ? this.options.alternatives : undefined;
    const routed = await Promise.all(pairs.map(async ([start, end]) => {
      const result = await this.routeRequest({
        waypoints: [start.coordinate, end.coordinate],
        ...(this.options.profileId ? { profileId: this.options.profileId } : {}),
        ...(requestAlternatives ? { alternatives: requestAlternatives } : {}),
        ...(this.options.routingOptions ? { options: this.options.routingOptions } : {}),
      }, signal);
      const candidates = result.routes.filter(({ legs }) => legs.length === 1);
      const leg = candidates[0]?.legs[0];
      if (!leg) throw new Error(`${this.provider.id} returned an unexpected number of route legs.`);
      return { start, end, leg, candidates };
    }));
    if (signal.aborted || waypointSignature(this.editor.document) !== waypointSignature(document)) return;

    this.replacePairs(document, new Map(routed.map(({ start, end, leg }) => [
      pairKey(start, end),
      leg,
    ])));
    for (const { start, end } of routed) {
      this.#pairSignatures.set(pairKey(start, end), pairSignature(start, end));
    }
    this.forgetRemovedPairs(document);
    const single = routed[0];
    if (single && routed.length === 1) {
      this.#candidates = single.candidates;
      this.#candidatePair = [single.start.id, single.end.id];
      this.setSuccess(0);
      return;
    }
    this.#candidates = [];
    this.#candidatePair = undefined;
    this.setState({
      status: "success",
      providerId: this.provider.id,
      routeCount: 1,
      selectedIndex: 0,
      alternatives: [],
    });
  }

  private applyCandidate(document: RouteDocument, candidate: RouteCandidate): void {
    const waypointPairs = routingWaypointPairs(document);
    const segments: RouteSegment[] = [];
    for (let index = 0; index < waypointPairs.length; index += 1) {
      const [start, end] = waypointPairs[index] ?? [];
      const leg = candidate.legs[index];
      if (!start || !end || !leg) continue;
      const existing = document.segments.find((segment) => (
        segment.startWaypointId === start.id && segment.endWaypointId === end.id
      ));
      segments.push(this.createSegment(start, end, leg, existing));
    }
    this.editor.execute({ type: "segments.replace", segments }, { history: "ignore" });
  }

  private replacePairs(document: RouteDocument, replacements: ReadonlyMap<string, RouteLeg>): void {
    const segments = routingWaypointPairs(document).flatMap(([start, end]) => {
      const leg = replacements.get(pairKey(start, end));
      if (leg) return [this.createSegment(start, end, leg, segmentForPair(document, start, end))];
      const existing = segmentForPair(document, start, end);
      return existing ? [existing] : [];
    });
    this.editor.execute({ type: "segments.replace", segments }, { history: "ignore" });
  }

  private rememberDocumentPairs(document: RouteDocument): void {
    this.#pairSignatures.clear();
    for (const [start, end] of routingWaypointPairs(document)) {
      if (segmentForPair(document, start, end)) {
        this.#pairSignatures.set(pairKey(start, end), pairSignature(start, end));
      }
    }
  }

  private rememberRoutedPairs(document: RouteDocument): void {
    this.#pairSignatures.clear();
    for (const [start, end] of routingWaypointPairs(document)) {
      this.#pairSignatures.set(pairKey(start, end), pairSignature(start, end));
    }
  }

  private forgetRemovedPairs(document: RouteDocument): void {
    const current = new Set(routingWaypointPairs(document).map(([start, end]) => pairKey(start, end)));
    for (const key of this.#pairSignatures.keys()) {
      if (!current.has(key)) this.#pairSignatures.delete(key);
    }
  }

  private async routeRequest(
    request: RoutingRequest,
    signal: AbortSignal,
  ): Promise<RoutingResult> {
    const key = routingResultCacheKey(this.provider.id, request);
    const cached = this.#resultCache.get(key);
    if (cached) return cached;
    const result = await this.provider.route(request, { signal });
    if (!signal.aborted) this.#resultCache.set(key, result);
    return result;
  }

  private setSuccess(selectedIndex: number): void {
    this.setState({
      status: "success",
      providerId: this.provider.id,
      routeCount: this.#candidates.length,
      selectedIndex,
      alternatives: this.#candidates.map(toAlternativeSummary),
    });
  }

  private createSegment(
    start: Waypoint,
    end: Waypoint,
    leg: RouteLeg,
    existing?: RouteSegment,
  ): RouteSegment {
    return {
      id: existing?.id ?? this.#createId(),
      startWaypointId: start.id,
      endWaypointId: end.id,
      geometry: leg.geometry,
      source: {
        providerId: this.provider.id,
        ...(this.options.profileId ? { profileId: this.options.profileId } : {}),
      },
      ...(leg.distanceMeters === undefined ? {} : {
        distanceMeters: leg.distanceMeters,
      }),
      ...(leg.durationSeconds === undefined ? {} : {
        durationSeconds: leg.durationSeconds,
      }),
      ...(leg.elevations === undefined ? {} : { elevations: leg.elevations }),
    };
  }

  private setState(state: RoutePlannerState): void {
    this.#state = state;
    for (const listener of this.#listeners) listener(state);
  }
}

function toAlternativeSummary(candidate: RouteCandidate, index: number): RouteAlternativeSummary {
  return {
    index,
    geometry: candidate.geometry,
    ...(candidate.distanceMeters === undefined ? {} : { distanceMeters: candidate.distanceMeters }),
    ...(candidate.durationSeconds === undefined ? {} : { durationSeconds: candidate.durationSeconds }),
    ...(candidate.elevations === undefined ? {} : {
      climbingMeters: elevationGain(candidate.elevations),
    }),
  };
}

function elevationGain(elevations: readonly number[]) {
  let gain = 0;
  for (let index = 1; index < elevations.length; index += 1) {
    gain += Math.max(0, (elevations[index] ?? 0) - (elevations[index - 1] ?? 0));
  }
  return gain;
}

function shouldRecalculate(
  document: RouteDocument,
  change: RouteEditorChange,
  previousSignature: string,
): boolean {
  if (change.type === "command" && change.command.type === "segments.replace") return false;
  return waypointSignature(document) !== previousSignature;
}

function waypointSignature(document: RouteDocument): string {
  const waypoints = document.waypoints
    .map(({ id, coordinate }) => `${id}:${coordinate.longitude},${coordinate.latitude}`)
    .join(";");
  return `${document.activeVariantId ?? "primary"}:${document.closed ? "closed" : "open"}:${waypoints}`;
}

function routingWaypoints(document: RouteDocument) {
  const waypoints = document.waypoints.map(({ coordinate }) => coordinate);
  const first = waypoints[0];
  return document.closed && first ? [...waypoints, first] : waypoints;
}

function routingWaypointPairs(
  document: RouteDocument,
): readonly (readonly [Waypoint, Waypoint])[] {
  const pairs: Array<readonly [Waypoint, Waypoint]> = [];
  for (let index = 0; index < document.waypoints.length - 1; index += 1) {
    const start = document.waypoints[index];
    const end = document.waypoints[index + 1];
    if (start && end) pairs.push([start, end]);
  }
  const first = document.waypoints[0];
  const last = document.waypoints.at(-1);
  if (document.closed && first && last) pairs.push([last, first]);
  return pairs;
}

function pairKey(start: Waypoint, end: Waypoint): string {
  return `${start.id}->${end.id}`;
}

function pairSignature(start: Waypoint, end: Waypoint): string {
  return [start, end]
    .map(({ coordinate }) => `${coordinate.longitude},${coordinate.latitude}`)
    .join(";");
}

function pendingLeg(start: Waypoint, end: Waypoint): PendingRouteLeg {
  return {
    startWaypointId: start.id,
    endWaypointId: end.id,
    geometry: {
      type: "LineString",
      coordinates: [start.coordinate, end.coordinate],
    },
  };
}

function segmentForPair(
  document: RouteDocument,
  start: Waypoint,
  end: Waypoint,
): RouteSegment | undefined {
  return document.segments.find(({ startWaypointId, endWaypointId }) => (
    startWaypointId === start.id && endWaypointId === end.id
  ));
}
