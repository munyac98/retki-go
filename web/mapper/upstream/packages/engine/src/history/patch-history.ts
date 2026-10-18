import { applyPatches, enablePatches, type Patch } from "immer";

enablePatches();

type HistoryEntry<State> = Readonly<{
  patches: readonly Patch[];
  inversePatches: readonly Patch[];
  group?: string;
  before?: State;
  after?: State;
}>;

export class PatchHistory<State extends object> {
  readonly #undoEntries: HistoryEntry<State>[] = [];
  readonly #redoEntries: HistoryEntry<State>[] = [];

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
    before?: State,
  ) {
    if (patches.length === 0) return;
    const previous = this.#undoEntries.at(-1);
    if (group && previous?.group === group) {
      this.#undoEntries[this.#undoEntries.length - 1] = {
        group,
        ...((previous.before ?? before) === undefined ? {} : { before: previous.before ?? before }),
        patches: [...previous.patches, ...patches],
        inversePatches: [...inversePatches, ...previous.inversePatches],
      };
    } else {
      this.#undoEntries.push({ patches, inversePatches, ...(group ? { group } : {}), ...(before === undefined ? {} : { before }) });
      if (this.#undoEntries.length > 100) this.#undoEntries.shift();
    }
    this.#redoEntries.length = 0;
  }

  undo(state: State): State {
    const entry = this.#undoEntries.pop();
    if (!entry) return state;
    this.#redoEntries.push(entry.before === undefined ? entry : { ...entry, after: state });
    return entry.before ?? applyPatches(state, entry.inversePatches);
  }

  redo(state: State): State {
    const entry = this.#redoEntries.pop();
    if (!entry) return state;
    this.#undoEntries.push(entry);
    return entry.after ?? applyPatches(state, entry.patches);
  }
}
