import type { RouteDocument } from "@the-mapper/engine";
import { legendEntries, legendTitle, routeBackground, type LegendEntry } from "../../route-legend";

export type { LegendEntry };

export function RouteLegend({ additionalEntries = [], route, status }: Readonly<{
  additionalEntries?: readonly LegendEntry[];
  route: RouteDocument;
  status?: string;
}>) {
  if (route.segments.length === 0) return null;
  const entries = legendEntries(route);
  return (
    <aside className="route-legend" aria-label="Route legend">
      <ul>
        <li className="route-legend-route">
          <span className="route-legend-line" style={{ background: routeBackground(route) }} />
          <strong>{legendTitle(route)}</strong>
        </li>
        {entries.map((entry) => (
          <li key={entry.id}>
            <span
              className={`route-legend-marker${entry.animated ? " is-animated" : ""}`}
              style={{ background: entry.color }}
            >
              {entry.icon ?? ""}
            </span>
            {entry.label}
          </li>
        ))}
        {additionalEntries.map((entry) => (
          <li key={entry.id}>
            <span
              className={`route-legend-surface is-${entry.decoration ?? "solid"}`}
              style={{ backgroundColor: entry.color }}
            />
            {entry.label}
          </li>
        ))}
        {status && <li className="route-legend-status">{status}</li>}
      </ul>
    </aside>
  );
}
