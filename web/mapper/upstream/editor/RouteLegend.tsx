import type { RouteDocument } from "@the-mapper/engine";

export type LegendEntry = Readonly<{
  id: string;
  label: string;
  color: string;
  icon?: string;
  animated?: boolean;
  decoration?: "dotted" | "dashed";
}>;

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
          <strong>{route.name}</strong>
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

function legendEntries(route: RouteDocument): LegendEntry[] {
  const usedTypeIds = new Set([
    ...route.sections.map(({ annotationTypeId }) => annotationTypeId),
    ...route.markers.map(({ annotationTypeId }) => annotationTypeId),
  ]);
  const entries: LegendEntry[] = route.annotationTypes
    .filter(({ id }) => usedTypeIds.has(id))
    .map(({ id, label, color, icon }) => ({
      id: `type:${id}`,
      label,
      color,
      ...(icon ? { icon } : {}),
    }));
  for (const section of route.sections) {
    if (section.annotationTypeId || !section.name) continue;
    entries.push({
      id: `section:${section.id}`,
      label: section.name,
      color: section.style?.color ?? route.style.color ?? "#2563eb",
      animated: section.style?.animation?.enabled === true,
    });
  }
  return entries;
}

function routeBackground(route: RouteDocument) {
  const gradient = route.style.gradient;
  if (!gradient || gradient.length < 2) return route.style.color ?? "#2563eb";
  return `linear-gradient(90deg, ${gradient.map(({ offset, color }) => (
    `${color} ${Math.round(offset * 100)}%`
  )).join(", ")})`;
}
