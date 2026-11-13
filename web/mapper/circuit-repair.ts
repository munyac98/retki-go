import {coordinateDistanceMeters, lineCoordinateAt, nearestLineOffset, routeAnchorOffset, routeDistanceMeters, type Coordinate, type RouteAnchor, type RouteDocument} from '@the-mapper/engine';
import {circuitSections, type CircuitSection} from './circuit';

/** A circuit end may move this far when the route is reshaped and still count as the same place. */
export const REATTACH_METERS = 30;

export type CircuitRepair = Readonly<{sections: readonly CircuitSection[]; removed: readonly CircuitSection[]; changed: boolean}>;

export function anchorCoordinate(doc: RouteDocument, anchor: RouteAnchor): Coordinate | undefined {
  const segment = doc.segments.find(({id}) => id === anchor.segmentId);
  return segment ? lineCoordinateAt(segment.geometry, anchor.offset) : undefined;
}

const resolves = (doc: RouteDocument, section: CircuitSection) =>
  routeAnchorOffset(doc, section.start) !== undefined && routeAnchorOffset(doc, section.end) !== undefined;

/**
 * The route point within REATTACH_METERS of `coordinate` whose distance along
 * the route is closest to `targetMeters`. A circuit starts and ends at the same
 * junction, so plain "nearest point" would put both ends in one place; the
 * distance along the route tells the first pass from the return.
 */
function reattach(doc: RouteDocument, coordinate: Coordinate, targetMeters: number, totalMeters: number): RouteAnchor | undefined {
  let best: {anchor: RouteAnchor; score: number} | undefined;
  for (const segment of doc.segments) {
    const offset = nearestLineOffset(segment.geometry, coordinate);
    const at = lineCoordinateAt(segment.geometry, offset);
    if (!at || coordinateDistanceMeters(at, coordinate) > REATTACH_METERS) continue;
    const anchor = {segmentId: segment.id, offset};
    const score = Math.abs((routeAnchorOffset(doc, anchor) ?? 0) * totalMeters - targetMeters);
    if (!best || score < best.score) best = {anchor, score};
  }
  return best?.anchor;
}

/**
 * After a route edit, keeps each circuit on the route: anchors that still
 * resolve are untouched; broken ones re-attach to the same places on the new
 * line; circuits whose loop is gone are removed.
 */
export function repairCircuits(previous: RouteDocument, next: RouteDocument): CircuitRepair {
  const sections = circuitSections(next);
  if (!sections.length || sections.every(section => resolves(next, section))) return {sections, removed: [], changed: false};
  const previousTotal = routeDistanceMeters(previous), nextTotal = routeDistanceMeters(next);
  const kept: CircuitSection[] = [], removed: CircuitSection[] = [];
  for (const section of sections) {
    if (resolves(next, section)) { kept.push(section); continue; }
    const startAt = anchorCoordinate(previous, section.start), endAt = anchorCoordinate(previous, section.end);
    const startOffset = routeAnchorOffset(previous, section.start), endOffset = routeAnchorOffset(previous, section.end);
    const start = startAt && startOffset !== undefined ? reattach(next, startAt, startOffset * previousTotal, nextTotal) : undefined;
    const end = endAt && endOffset !== undefined ? reattach(next, endAt, endOffset * previousTotal, nextTotal) : undefined;
    const newStart = start && routeAnchorOffset(next, start), newEnd = end && routeAnchorOffset(next, end);
    if (start && end && newStart !== undefined && newEnd !== undefined && newEnd > newStart) kept.push({...section, start, end});
    else removed.push(section);
  }
  return {sections: kept, removed, changed: true};
}

/** Restores circuits removed by an edit once their anchors resolve again (e.g. after undo). */
export function restorableCircuits(doc: RouteDocument, removed: readonly CircuitSection[]): CircuitSection[] {
  const present = new Set(circuitSections(doc).map(({id}) => id));
  return removed.filter(section => !present.has(section.id) && resolves(doc, section));
}
