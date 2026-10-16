import { applyPatches, enablePatches, type Patch } from "immer";

enablePatches();

type HistoryEntry = Readonly<{
  patches: readonly Patch[];
  inversePatches: readonly Patch[];
  group?: string;
}>;

export class PatchHistory<State extends object> {
  readonly #undoEntries: HistoryEntry[] = [];
  readonly #redoEntries: HistoryEntry[] = [];

  get canUndo() {
    return this.#undoEntries.length > 0;
  }

  get canRedo() {
    return this.#redoEntries.length > 0;
  }

  clear() {
    this.#undoEntries.length = 0;
    this.#redoEntries.length = 0;
  }

  record(
    patches: readonly Patch[],
    inversePatches: readonly Patch[],
    group?: string,
  ) {
    if (patches.length === 0) return;
    const previous = this.#undoEntries.at(-1);
    if (group && previous?.group === group) {
      this.#undoEntries[this.#undoEntries.length - 1] = {
        group,
        patches: [...previous.patches, ...patches],
        inversePatches: [...inversePatches, ...previous.inversePatches],
      };
    } else {
      this.#undoEntries.push({ patches, inversePatches, ...(group ? { group } : {}) });
    }
    this.#redoEntries.length = 0;
  }

  undo(state: State): State {
    const entry = this.#undoEntries.pop();
    if (!entry) return state;
    this.#redoEntries.push(entry);
    return applyPatches(state, entry.inversePatches);
  }

  redo(state: State): State {
    const entry = this.#redoEntries.pop();
    if (!entry) return state;
    this.#undoEntries.push(entry);
    return applyPatches(state, entry.patches);
  }
}
