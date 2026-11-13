import {variantName} from "./variant-name";
import type { RouteDocument } from '@the-mapper/engine';
import { GRADE_BANDS, routeColors } from '@the-mapper/map-gl';

// Legend data shared by the builder's legend and the public route preview.
export type LegendEntry = Readonly<{
  id: string;
  label: string;
  color: string;
  icon?: string;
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
  if (route.style.colorBy === 'grade') {
    for (const band of GRADE_BANDS) entries.push({ id: `grade:${band.id}`, label: band.label, color: band.color });
  }
  for (const section of route.sections) {
    if (section.annotationTypeId || !section.name) continue;
    entries.push({
      id: `section:${section.id}`,
      label: section.name,
      color: section.style?.color ?? route.style.color ?? '#2563eb',
    });
  }
  return entries;
}

// Keep legends consistent with the named variant tabs.
export function legendTitle(route: RouteDocument): string {
  const variants = route.variants ?? [];
  const index = variants.findIndex(({ id }) => id === route.activeVariantId);
  return index >= 0 ? variantName(variants[index].name || route.name) : route.name;
}

export function routeBackground(route: RouteDocument): string {
  const color = route.style.color ?? '#285b4d';
  if (route.style.colorBy === 'grade') return `linear-gradient(90deg, ${GRADE_BANDS.map(band => band.color).join(', ')})`;
  const colors = routeColors(route.style);
  if (!colors) return color;
  const mode = route.style.gradientMode ?? 'blend';
  if (mode === 'blend') return `linear-gradient(90deg, ${colors.join(', ')})`;
  // Bands run along the swatch; a ribbon's stripes run across it, like the line.
  const stops = colors.map((stop, index) => `${stop} ${index / colors.length * 100}% ${(index + 1) / colors.length * 100}%`);
  return `linear-gradient(${mode === 'ribbon' ? '180deg' : '90deg'}, ${stops.join(', ')})`;
}
