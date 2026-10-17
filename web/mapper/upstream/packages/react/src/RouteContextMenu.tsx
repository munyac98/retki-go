import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import type {
  RouteContextAction,
  RouteContextActionContext,
  RouteContextActionRegistry,
} from "@the-mapper/renderer";

export function RouteContextMenu({
  registry,
  context,
  defaultActions = [],
  title,
  className,
  style,
  anchorPoint,
  boundary,
  renderIcon,
  onClose,
  children,
}: Readonly<{
  registry: RouteContextActionRegistry;
  context: RouteContextActionContext;
  defaultActions?: readonly RouteContextAction[];
  title?: ReactNode;
  className?: string;
  style?: CSSProperties;
  anchorPoint?: Readonly<{ x: number; y: number }>;
  boundary?: HTMLElement | null;
  renderIcon?(icon: string): ReactNode;
  onClose(): void;
  children?: ReactNode;
}>) {
  const element = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<CSSProperties>({ left: 8, top: 8 });
  // Measure the real panel, including fields added by a marker category.
  // Bounds belong to the map shell, so the elevation panel stays exposed.
  useLayoutEffect(() => {
    const panel = element.current;
    const parent = boundary ?? panel?.offsetParent;
    if (!panel || !(parent instanceof HTMLElement) || !anchorPoint) return;
    const place = () => {
      const bounds = parent.getBoundingClientRect();
      const left = Math.max(8, Math.min(anchorPoint.x + 8, parent.clientWidth - panel.offsetWidth - 8)) + (boundary ? bounds.left : 0);
      const top = Math.max(8, Math.min(anchorPoint.y + 8, parent.clientHeight - panel.offsetHeight - 8)) + (boundary ? bounds.top : 0);
      const maxHeight = parent.clientHeight - 16;
      const maxWidth = parent.clientWidth - 16;
      setPosition(previous => previous.left === left && previous.top === top && previous.maxHeight === maxHeight && previous.maxWidth === maxWidth
        ? previous : { left, top, maxHeight, maxWidth, ...(boundary ? { position: "fixed" } : {}) });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(panel);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [anchorPoint?.x, anchorPoint?.y, boundary]);
  const [running, setRunning] = useState<string>();
  const [error, setError] = useState<string>();
  const actions = registry.resolve(context, defaultActions);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function run(action: RouteContextAction) {
    setRunning(action.id);
    setError(undefined);
    void Promise.resolve(action.run())
      .then(() => {
        setRunning(undefined);
        if (action.closeOnRun !== false) onClose();
      })
      .catch((cause: unknown) => {
        setRunning(undefined);
        setError(cause instanceof Error ? cause.message : String(cause));
      });
  }

  const menu = (
    <div ref={element} className={className} style={anchorPoint ? { ...style, ...position } : style} role="dialog" aria-label="Route actions">
      <div className="route-context-menu-header">
        {title && <strong>{title}</strong>}
        <button type="button" aria-label="Close route actions" onClick={onClose}>×</button>
      </div>
      {children}
      {actions.map((action, index) => (
        <button
          key={action.id}
          type="button"
          className={action.tone === "danger" ? "is-danger" : undefined}
          data-action-group={action.group}
          data-group-start={index > 0 && actions[index - 1]?.group !== action.group ? "true" : undefined}
          disabled={action.disabled || running !== undefined}
          onClick={() => run(action)}
        >
          {action.icon && renderIcon?.(action.icon)}
          <span>{running === action.id ? "Working…" : action.label}</span>
        </button>
      ))}
      {error && <p role="alert">{error}</p>}
    </div>
  );
  // Escape the fixed map shell's stacking context, without lifting the map itself.
  return boundary ? createPortal(menu, document.body) : menu;
}
