import type { RouteMarkerPresentation } from "@the-mapper/engine";

export type RouteMarkerKind = Readonly<{
  id: string;
  label: string;
  category: string;
  description?: string;
  presentation?: RouteMarkerPresentation;
  fields?: readonly RouteMarkerField[];
}>;

export type RouteMarkerField = Readonly<{
  key: string;
  label: string;
  type: "text" | "number" | "boolean" | "select";
  placeholder?: string;
  options?: readonly Readonly<{ value: string; label: string }>[];
}>;

export class RouteMarkerKindRegistry {
  readonly #kinds = new Map<string, RouteMarkerKind>();
  readonly #listeners = new Set<() => void>();

  constructor(kinds: readonly RouteMarkerKind[] = []) {
    for (const kind of kinds) this.#kinds.set(kind.id, kind);
  }

  get(id: string) {
    return this.#kinds.get(id);
  }

  values() {
    return [...this.#kinds.values()];
  }

  register(kind: RouteMarkerKind) {
    if (!kind.id.trim() || !kind.label.trim()) throw new Error("A marker kind needs an id and label.");
    const registered = { ...kind };
    this.#kinds.set(kind.id, registered);
    this.#emit();
    return () => {
      if (this.#kinds.get(kind.id) !== registered) return;
      this.#kinds.delete(kind.id);
      this.#emit();
    };
  }

  subscribe(listener: () => void) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  #emit() {
    for (const listener of this.#listeners) listener();
  }
}
