import type { RouteDocument } from '@the-mapper/engine';

// Legend data shared by the builder's legend and the public route preview.
export type LegendEntry = Readonly<{
  id: string;
  label: string;
  color: string;
  icon?: string;
  animated?: boolean;
  decoration?: 'dotted' | 'dashed';
}>;

// legendEntries lists the section and marker types a route uses, plus named sections without a type.
export function legendEntries(route: RouteDocument): LegendEntry[] {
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
      color: section.style?.color ?? route.style.color ?? '#2563eb',
      animated: section.style?.animation?.enabled === true,
    });
  }
  return entries;
}

// legendTitle names the selected variant. The first variant is the route itself and shows the route name,
// matching the variant tabs on the public page.
export function legendTitle(route: RouteDocument): string {
  const variants = route.variants ?? [];
  const index = variants.findIndex(({ id }) => id === route.activeVariantId);
  return index > 0 ? variants[index].name || route.name : route.name;
}

export function routeBackground(route: RouteDocument): string {
  const gradient = route.style.gradient;
  if (!gradient || gradient.length < 2) return route.style.color ?? '#2563eb';
  return `linear-gradient(90deg, ${gradient.map(({ offset, color }) => (
    `${color} ${Math.round(offset * 100)}%`
  )).join(', ')})`;
}
