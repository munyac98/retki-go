import { useEffect, useMemo, useRef } from 'react';
import { coordinateDistanceMeters, lineCoordinateAt, lineDistanceMeters, routeVariantSegments, type Coordinate, type RouteDocument } from '@the-mapper/engine';
import { surfaceReport } from './surfaces';

type Finding = { text: string; point: Coordinate };

export function RouteReview({ document, getMap, onClose }: { document: RouteDocument; getMap(): any; onClose(): void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => { close.current?.focus(); }, []);
  const closePanel = () => {
    onClose();
    requestAnimationFrame(() => window.document.querySelector<HTMLButtonElement>('[aria-controls="route-review-panel"]')?.focus());
  };
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); closePanel(); }
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [onClose]);
  const findings = useMemo(() => {
    const result: Finding[] = [];
    let climbCount = 0;
    for (const [index, segment] of document.segments.entries()) {
      const points = segment.geometry.coordinates, previous = document.segments[index - 1];
      if (previous && coordinateDistanceMeters(previous.geometry.coordinates.at(-1)!, points[0]) > 20) {
        result.push({ text: 'Gap between route legs. Check this connection.', point: points[0] });
      }
      if (previous && lineDistanceMeters(segment.geometry) > 100
        && coordinateDistanceMeters(previous.geometry.coordinates[0], points.at(-1)!) < 15
        && coordinateDistanceMeters(previous.geometry.coordinates.at(-1)!, points[0]) < 15) {
        result.push({ text: 'Possible backtrack. Is retracing this leg intentional?', point: points[0] });
      }
      let windowStart = 0, windowDistance = 0, lastClimb = -Infinity;
      for (let pointIndex = 1; pointIndex < points.length; pointIndex++) {
        const distance = coordinateDistanceMeters(points[pointIndex - 1], points[pointIndex]);
        if (distance > 1000 && result.filter(f => f.text.startsWith('Sparse')).length < 3) {
          result.push({ text: `Sparse geometry: ${(distance / 1000).toFixed(1)} km between shape points. Check the path.`, point: points[pointIndex] });
        }
        windowDistance += distance;
        if (segment.elevations?.length === points.length && windowDistance >= 150) {
          const grade = (segment.elevations[pointIndex] - segment.elevations[windowStart]) / windowDistance * 100;
          if (grade >= 12 && climbCount < 3 && pointIndex - lastClimb > 5) {
            result.push({ text: `Steep climb estimate: ${Math.round(grade)}% over ${Math.round(windowDistance)} m.`, point: points[windowStart] });
            climbCount++; lastClimb = pointIndex;
          }
          windowStart = pointIndex; windowDistance = 0;
        }
      }
      if (result.length >= 12) break;
    }
    if (document.closed && document.segments.length) {
      const start = document.segments[0].geometry.coordinates[0], end = document.segments.at(-1)!.geometry.coordinates.at(-1)!;
      if (coordinateDistanceMeters(start, end) > 20) result.push({ text: 'The loop does not meet its start. Check the closing leg.', point: end });
    }
    return result.slice(0, 12);
  }, [document.segments, document.closed]);

  const plan = useMemo(() => {
    const variants = document.variants ?? [];
    if (variants.length < 2) return undefined;
    const paths = variants.map(variant => ({ variant, segments: routeVariantSegments(variant, document.variantNetwork) }));
    const base = paths[0].segments;
    if (!base.length) return undefined;
    const start = base[0].geometry.coordinates[0], finish = base.at(-1)!.geometry.coordinates.at(-1)!;
    const sameStart = paths.every(({ segments }) => segments.length && coordinateDistanceMeters(start, segments[0].geometry.coordinates[0]) <= 25);
    const sameFinish = paths.every(({ segments }) => segments.length && coordinateDistanceMeters(finish, segments.at(-1)!.geometry.coordinates.at(-1)!) <= 25);
    const regroups = new Map<string, { label: string; variants: Set<string>; point: Coordinate }>();
    for (const { variant, segments } of paths) {
      for (const marker of variant.markers ?? []) {
        if (marker.kind !== 'regroup') continue;
        const segment = segments.find(item => item.id === marker.anchor.segmentId);
        const point = segment && lineCoordinateAt(segment.geometry, marker.anchor.offset);
        if (!point) continue;
        const item = regroups.get(marker.id) ?? { label: marker.label || 'Regroup', variants: new Set<string>(), point };
        if (coordinateDistanceMeters(item.point, point) <= 25) item.variants.add(variant.id);
        regroups.set(marker.id, item);
      }
    }
    return { sameStart, sameFinish, regroups: [...regroups.values()].filter(item => item.variants.size > 1), count: variants.length };
  }, [document.variants, document.variantNetwork]);
  const report = surfaceReport(document);
  const unknown = report ? Math.max(0, Number(report.totals?.unknown ?? 0)) : 0;
  const total = report ? Number(report.totalMeters) : 0;
  const unknownPercent = total > 0 ? Math.min(100, Math.round(unknown / total * 100)) : 100;
  const checkedAt = report?.checkedAt && new Date(report.checkedAt);
  const focus = (point: Coordinate) => getMap()?.easeTo({ center: [point.longitude, point.latitude], zoom: 14, duration: 500 });
  return <section id="route-review-panel" className="retki-climb-inspector retki-route-review" aria-label="Route review">
    <div className="retki-range-heading"><span>Route review <small>{findings.length ? `${findings.length} to check` : 'Local checks'}</small></span><button ref={close} type="button" aria-label="Close route review" onClick={closePanel}>×</button></div>
    <div className="retki-review-content">
      <p className="control-hint">Checks the active variant's geometry and elevation. Road access and current conditions still need a human check.</p>
      {findings.length ? <ul className="retki-review-list">{findings.map((finding, index) => <li key={index}><button type="button" onClick={() => focus(finding.point)}>{finding.text}</button></li>)}</ul>
        : <p className="control-hint">No geometry warnings found by these checks.</p>}
      {findings.length === 12 && <p className="control-hint">Showing the first 12 warnings.</p>}
      <div className="retki-review-surface"><span>Surface coverage</span><p>{report ? `${100 - unknownPercent}% classified · ${unknownPercent}% unknown` : 'Not checked. Surface type is unknown.'}</p>
        {checkedAt && Number.isFinite(checkedAt.getTime()) && <small>Map-data estimate · checked {checkedAt.toLocaleString()}</small>}</div>
      {plan && <div className="retki-group-plan"><span>Group plan · {plan.count} variants</span><p>{plan.sameStart ? 'Starts within 25 m of A' : 'Different starts — coordinate meeting points'}</p><p>{plan.sameFinish ? 'Finishes within 25 m of A' : 'Different finishes — plan where to regroup'}</p>
        {plan.regroups.length ? <ul className="retki-review-list">{plan.regroups.map((regroup, index) => <li key={index}><button type="button" onClick={() => focus(regroup.point)}>{regroup.label} · shared by {regroup.variants.size} variants</button></li>)}</ul>
          : <p>No shared regroup markers. Add them where groups should meet.</p>}</div>}
    </div>
  </section>;
}
