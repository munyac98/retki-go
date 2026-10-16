import type { Coordinate, RouteDocument } from "@the-mapper/engine";
import type { RouteRendererTarget } from "./route-renderer.js";

export type RouteContextActionContext = Readonly<{
  document: RouteDocument;
  target: RouteRendererTarget;
  coordinate: Coordinate;
}>;

export type RouteContextAction = Readonly<{
  id: string;
  label: string;
  group?: string;
  icon?: string;
  disabled?: boolean;
  closeOnRun?: boolean;
  tone?: "default" | "danger";
  run(): void | Promise<void>;
}>;

export type RouteContextActionProvider = Readonly<{
  id: string;
  priority?: number;
  actions(context: RouteContextActionContext): readonly RouteContextAction[];
}>;

/** Host-owned registry. Higher-priority providers may replace actions by ID. */
export class RouteContextActionRegistry {
  readonly #providers = new Map<string, RouteContextActionProvider>();

  register(provider: RouteContextActionProvider): () => void {
    this.#providers.set(provider.id, provider);
    return () => {
      if (this.#providers.get(provider.id) === provider) this.#providers.delete(provider.id);
    };
  }

  resolve(
    context: RouteContextActionContext,
    defaults: readonly RouteContextAction[] = [],
  ): readonly RouteContextAction[] {
    const providers = [...this.#providers.values()].sort(
      (left, right) => (right.priority ?? 0) - (left.priority ?? 0),
    );
    const actions = new Map<string, RouteContextAction>();
    for (const provider of providers) {
      for (const action of provider.actions(context)) {
        if (!actions.has(action.id)) actions.set(action.id, action);
      }
    }
    for (const action of defaults) {
      if (!actions.has(action.id)) actions.set(action.id, action);
    }
    return [...actions.values()];
  }
}
