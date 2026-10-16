import {
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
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
  renderIcon?(icon: string): ReactNode;
  onClose(): void;
  children?: ReactNode;
}>) {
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

  return (
    <div className={className} style={style} role="dialog" aria-label="Route actions">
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
}
