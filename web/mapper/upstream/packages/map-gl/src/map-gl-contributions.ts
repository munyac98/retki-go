import type { RouteDocument } from "@the-mapper/engine";
import type { RendererImageRegistry, RouteAlternativeOverlay } from "@the-mapper/renderer";
import type { Map as MapLibreMap } from "maplibre-gl";

export type MapGlContributionContext = Readonly<{
  map: MapLibreMap;
  rendererId: string;
  container: HTMLElement;
  assets?: RendererImageRegistry;
  imageId(assetId: string, use: "direction" | "marker" | "pattern"): string;
  getDocument(): RouteDocument;
}>;

export type MapGlContributionSession = Readonly<{
  setDocument?(document: RouteDocument): void;
  setRouteAlternatives?(alternatives: readonly RouteAlternativeOverlay[]): void;
  destroy?(): void;
}>;

export type MapGlContribution = Readonly<{
  id: string;
  renderers?: readonly string[];
  mount(context: MapGlContributionContext): void | MapGlContributionSession;
}>;

export type MapGlContributionChange =
  | Readonly<{ type: "set"; contribution: MapGlContribution }>
  | Readonly<{ type: "remove"; id: string }>;

export class MapGlContributionRegistry {
  readonly #contributions = new Map<string, MapGlContribution>();
  readonly #listeners = new Set<(change: MapGlContributionChange) => void>();

  values(): readonly MapGlContribution[] {
    return [...this.#contributions.values()];
  }

  register(contribution: MapGlContribution): () => void {
    const id = contribution.id.trim();
    if (!id) throw new Error("A Map GL contribution needs an id.");
    if (this.#contributions.has(id)) {
      throw new Error(`Map GL contribution ${id} is already registered.`);
    }
    const registered = { ...contribution, id };
    this.#contributions.set(id, registered);
    this.#emit({ type: "set", contribution: registered });
    return () => {
      if (this.#contributions.get(id) !== registered) return;
      this.#contributions.delete(id);
      this.#emit({ type: "remove", id });
    };
  }

  subscribe(listener: (change: MapGlContributionChange) => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  #emit(change: MapGlContributionChange): void {
    for (const listener of this.#listeners) listener(change);
  }
}
