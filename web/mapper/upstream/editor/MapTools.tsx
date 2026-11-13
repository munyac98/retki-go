import {useEffect, useRef, useState, type ReactNode} from "react";
import type {RouteDocument, RouteEditor} from "@the-mapper/engine";
import {useRoutingPending} from "../../routing-activity";

type Props = Readonly<{
  route: RouteDocument;
  editor: RouteEditor;
  distanceKm: number;
  climbingM?: number;
  pointsVisible: boolean;
  onTogglePoints(): void;
  onToggleLoop(): void;
  onClear(): void;
  onFit(): void;
  mapSettings: ReactNode;
}>;

const ICONS = {
  undo: <><path d="M9 14 4 9l5-5" /><path d="M4 9h10a6 6 0 0 1 0 12h-3" /></>,
  redo: <><path d="m15 14 5-5-5-5" /><path d="M20 9H10a6 6 0 0 0 0 12h3" /></>,
  reverse: <><path d="M7 4 3 8l4 4" /><path d="M3 8h14" /><path d="m17 20 4-4-4-4" /><path d="M21 16H7" /></>,
  loop: <><path d="M17 2l4 4-4 4" /><path d="M3 11V9a3 3 0 0 1 3-3h15" /><path d="m7 22-4-4 4-4" /><path d="M21 13v2a3 3 0 0 1-3 3H3" /></>,
  fit: <><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></>,
  points: <><circle cx="6" cy="17" r="2.5" /><circle cx="18" cy="7" r="2.5" /><path d="M8 15.5 16 8.5" /></>,
  clear: <><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" /></>,
} as const;

function ToolIcon({name}: Readonly<{name: keyof typeof ICONS}>) {
  return <svg className="retki-tool-icon" viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>;
}

function ToolButton({icon, label, onClick, disabled, pressed, danger}: Readonly<{
  icon: keyof typeof ICONS; label: string; onClick(): void; disabled?: boolean; pressed?: boolean; danger?: boolean;
}>) {
  return (
    <button type="button" className={danger ? "retki-tool retki-tool--danger" : "retki-tool"}
      aria-label={label} title={label} disabled={disabled} aria-pressed={pressed} onClick={onClick}>
      <ToolIcon name={icon} />
    </button>
  );
}

/** Always-visible route commands; only basemap settings live in a menu. */
export function MapTools({route, editor, distanceKm, climbingM, pointsVisible,
  onTogglePoints, onToggleLoop, onClear, onFit, mapSettings}: Props) {
  const toolbar = useRef<HTMLDivElement>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const geometryLocked = !!route.geometryLocked;
  const hasRoute = route.segments.length > 0;
  const routing = useRoutingPending();

  useEffect(() => {
    if (!settingsOpen) return;
    const dismiss = (event: MouseEvent) => {
      const target = event.target as Element;
      if (toolbar.current?.contains(target)) return;
      setSettingsOpen(false);
      // Closing the menu over the canvas must not add a waypoint.
      if (target.closest(".route-map")) { event.preventDefault(); event.stopPropagation(); }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      setSettingsOpen(false);
      toolbar.current?.querySelector<HTMLButtonElement>("[data-tool-trigger]")?.focus({preventScroll: true});
    };
    document.addEventListener("click", dismiss, true);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("click", dismiss, true); document.removeEventListener("keydown", escape); };
  }, [settingsOpen]);

  // A second click confirms; the armed state lapses so a stray click later is harmless.
  useEffect(() => {
    if (!confirmingClear) return;
    const timer = window.setTimeout(() => setConfirmingClear(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmingClear]);

  // ⌘Z / ⇧⌘Z (Ctrl elsewhere) outside text fields, where native undo applies.
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.key.toLowerCase() !== "z") return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      event.preventDefault();
      if (event.shiftKey) { if (editor.canRedo) editor.redo(); }
      else if (editor.canUndo) editor.undo();
    };
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [editor]);

  return (
    <div ref={toolbar} className="retki-map-tools" aria-label="Map tools" data-expanded={settingsOpen}>
      {routing ? (
        <p className="retki-map-tools__stats retki-map-tools__stats--routing" role="status">
          <span className="retki-routing-spinner" aria-hidden="true" />Routing…
        </p>
      ) : hasRoute && (
        <p className="retki-map-tools__stats" aria-label="Route summary">
          <strong>{distanceKm.toFixed(1)} km</strong>
          {climbingM != null && <span>↑ {Math.round(climbingM)} m</span>}
        </p>
      )}
      <div className="retki-map-tools__group" role="toolbar" aria-label="Route tools">
        <ToolButton icon="undo" label="Undo (⌘Z)" disabled={!editor.canUndo} onClick={() => editor.undo()} />
        <ToolButton icon="redo" label="Redo (⇧⌘Z)" disabled={!editor.canRedo} onClick={() => editor.redo()} />
        <span className="retki-map-tools__divider" aria-hidden="true" />
        <ToolButton icon="reverse" label="Reverse direction" disabled={geometryLocked || route.waypoints.length < 2}
          onClick={() => editor.execute({type: "route.reverse"})} />
        <ToolButton icon="loop" label={route.closed ? "Open loop" : "Close loop"} pressed={route.closed}
          disabled={geometryLocked || (!route.closed && route.waypoints.length < 2)} onClick={onToggleLoop} />
        <ToolButton icon="fit" label="Fit route to screen" disabled={route.waypoints.length === 0} onClick={onFit} />
        <ToolButton icon="points" label={pointsVisible ? "Hide stops" : "Show stops"} pressed={!pointsVisible}
          onClick={onTogglePoints} />
        <span className="retki-map-tools__divider" aria-hidden="true" />
        <ToolButton icon="clear" danger={confirmingClear}
          label={confirmingClear ? "Click again to clear the route" : "Clear route"}
          disabled={!hasRouteContent(route)}
          onClick={() => {
            if (!confirmingClear) { setConfirmingClear(true); return; }
            setConfirmingClear(false);
            onClear();
          }} />
      </div>
      <button type="button" className="retki-tool retki-tool--menu" data-tool-trigger="map"
        aria-label="Map settings" title="Map settings"
        aria-expanded={settingsOpen} aria-controls="map-settings-panel"
        onClick={() => setSettingsOpen(open => !open)}><ToolIcon name="layers" /></button>
      <section id="map-settings-panel" className="retki-map-tools__body" aria-label="Map settings" hidden={!settingsOpen}>
        {mapSettings}
      </section>
      {confirmingClear && <p className="retki-map-tools__confirm" role="status">Click the bin again to clear the route.</p>}
    </div>
  );
}

function hasRouteContent(route: RouteDocument) {
  return route.waypoints.length > 0
    || route.segments.length > 0
    || route.sections.length > 0
    || route.markers.length > 0;
}
