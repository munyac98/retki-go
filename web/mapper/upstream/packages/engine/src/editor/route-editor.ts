import { freeze, produceWithPatches } from "immer";
import type { RouteDocument } from "../document/route-document.js";
import { migrateRouteVariantNetwork } from "../document/variant-migration.js";
import { PatchHistory } from "../history/patch-history.js";
import { applyEditorCommand } from "./apply-command.js";
import type { RouteEditorCommand } from "./command.js";

export type RouteEditorOptions = Readonly<{
  createId?: () => string;
  now?: () => Date;
}>;

export type ExecuteCommandOptions = Readonly<{
  history?: "ignore" | "record";
  historyGroup?: string;
}>;

export type RouteEditorChange =
  | Readonly<{ type: "command"; command: RouteEditorCommand }>
  | Readonly<{ type: "commands"; commands: readonly RouteEditorCommand[] }>
  | Readonly<{ type: "history.undo" }>
  | Readonly<{ type: "history.redo" }>
  | Readonly<{ type: "document.replace" }>;

export type RouteEditorListener = (
  document: RouteDocument,
  change: RouteEditorChange,
) => void;

export class RouteEditor {
  #document: RouteDocument;
  readonly #history = new PatchHistory<RouteDocument>();
  readonly #listeners = new Set<RouteEditorListener>();
  readonly #createId: () => string;
  readonly #now: () => Date;

  constructor(document: RouteDocument, options: RouteEditorOptions = {}) {
    this.#document = freeze(migrateRouteVariantNetwork(document), true);
    this.#createId = options.createId ?? (() => crypto.randomUUID());
    this.#now = options.now ?? (() => new Date());
  }

  get document() {
    return this.#document;
  }

  get canUndo() {
    return this.#history.canUndo;
  }

  get canRedo() {
    return this.#history.canRedo;
  }

  execute(command: RouteEditorCommand, options: ExecuteCommandOptions = {}) {
    const previous = this.#document;
    const [document, patches, inversePatches] = produceWithPatches(this.#document, (draft) => {
      applyEditorCommand(draft, command, {
        createId: this.#createId,
        now: () => this.#now().toISOString(),
      });
    });
    if (options.history !== "ignore") {
      this.#history.record(patches, inversePatches, options.historyGroup, affectsGeometry(command) ? previous : undefined);
    }
    this.#document = document;
    if (document !== previous) this.#notify({ type: "command", command });
    return document;
  }

  executeAll(commands: readonly RouteEditorCommand[], options: ExecuteCommandOptions = {}) {
    const previous = this.#document;
    const [document, patches, inversePatches] = produceWithPatches(this.#document, (draft) => {
      for (const command of commands) {
        applyEditorCommand(draft, command, {
          createId: this.#createId,
          now: () => this.#now().toISOString(),
        });
      }
    });
    if (options.history !== "ignore") {
      this.#history.record(patches, inversePatches, options.historyGroup, commands.some(affectsGeometry) ? previous : undefined);
    }
    this.#document = document;
    if (document !== previous) this.#notify({ type: "commands", commands });
    return document;
  }

  replaceDocument(document: RouteDocument) {
    this.#document = freeze(migrateRouteVariantNetwork(document), true);
    this.#history.clear();
    this.#notify({ type: "document.replace" });
    return this.#document;
  }

  undo() {
    const previous = this.#document;
    this.#document = this.#history.undo(this.#document);
    if (this.#document !== previous) this.#notify({ type: "history.undo" });
    return this.#document;
  }

  redo() {
    const previous = this.#document;
    this.#document = this.#history.redo(this.#document);
    if (this.#document !== previous) this.#notify({ type: "history.redo" });
    return this.#document;
  }

  subscribe(listener: RouteEditorListener) {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  #notify(change: RouteEditorChange) {
    for (const listener of this.#listeners) listener(this.#document, change);
  }
}

// Geometry commands need their immutable pre-action document: routing and terrain
// arrive asynchronously outside the waypoint patch. Capture the settled state on
// undo for exact redo, including segment IDs and annotation anchors. Other edits
// keep small patches so undoing a name/color cannot discard a routing result.
function affectsGeometry(command: RouteEditorCommand) {
  return command.type.startsWith("waypoint.") || command.type === "segments.replace"
    || ["route.clear", "route.reverse", "route.closeLoop", "route.openLoop", "variant.add",
      "variant.remove", "variant.select", "variant.branch.add", "variant.branch.assign",
      "variant.branch.unassign"].includes(command.type);
}
