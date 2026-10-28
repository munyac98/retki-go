import {useEffect, useRef, useState, type ReactNode} from "react";
import type {RouteDocument, RouteEditor} from "@the-mapper/engine";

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

/** Owns menu state and dismissal; routing and document persistence stay with the builder. */
export function MapTools({route, editor, distanceKm, climbingM, pointsVisible,
  onTogglePoints, onToggleLoop, onClear, onFit, mapSettings}: Props) {
  const toolbar = useRef<HTMLDivElement>(null);
  const [openTools, setOpenTools] = useState<"route" | "map" | null>(null);
  useEffect(() => {
    if (!openTools) return;
    const dismiss = (event: MouseEvent) => {
      const target = event.target as Element;
      if (toolbar.current?.contains(target)) return;
      setOpenTools(null);
      // Closing a tool panel over the canvas must not add a waypoint.
      if (target.closest('.route-map')) { event.preventDefault(); event.stopPropagation(); }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      setOpenTools(null);
      toolbar.current?.querySelector<HTMLButtonElement>(`[data-tool-trigger="${openTools}"]`)?.focus({preventScroll: true});
    };
    document.addEventListener('click', dismiss, true);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('click', dismiss, true); document.removeEventListener('keydown', escape); };
  }, [openTools]);
  const [confirmingClear, setConfirmingClear] = useState(false);
  useEffect(() => { if (openTools !== "route") setConfirmingClear(false); }, [openTools]);

  return (
    <div ref={toolbar} className="retki-map-tools" aria-label="Map tools" data-expanded={openTools !== null}>
      <button type="button" className="retki-tool-toggle" data-tool-trigger="route"
        aria-expanded={openTools === "route"} aria-controls="route-tools-panel"
        onClick={() => setOpenTools(openTools === "route" ? null : "route")}>Route tools</button>
      <button type="button" className="retki-tool-toggle" data-tool-trigger="map"
        aria-expanded={openTools === "map"} aria-controls="map-settings-panel"
        onClick={() => setOpenTools(openTools === "map" ? null : "map")}>Map settings</button>
      <section id="route-tools-panel" className="retki-map-tools__body" aria-label="Route tools" hidden={openTools !== "route"}>
        <section className="control-card route-summary" aria-label="Route summary">
          <dl className="route-stats">
            <div><dt>Distance</dt><dd>{distanceKm.toFixed(1)} km</dd></div>
            <div><dt>Climbing</dt><dd>{climbingM == null ? "—" : `${Math.round(climbingM)} m`}</dd></div>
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
              onClick={onToggleLoop}
            >
              {route.closed ? "Open loop" : "Close loop"}
            </button>
            <button type="button" disabled={!editor.canUndo} onClick={() => editor.undo()}>Undo</button>
            <button type="button" disabled={!editor.canRedo} onClick={() => editor.redo()}>Redo</button>
            <button
              type="button"
              aria-pressed={!pointsVisible}
              onClick={onTogglePoints}
            >
              {pointsVisible ? "Hide points" : "Show points"}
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
                onClear();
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
      </section>
      <section id="map-settings-panel" className="retki-map-tools__body" aria-label="Map settings" hidden={openTools !== "map"}>
        {mapSettings}
        <button type="button" disabled={route.waypoints.length === 0}
          onClick={onFit}>Fit route</button>
      </section>
    </div>
  );
}

function hasRouteContent(route: RouteDocument) {
  return route.waypoints.length > 0
    || route.segments.length > 0
    || route.sections.length > 0
    || route.markers.length > 0;
}
