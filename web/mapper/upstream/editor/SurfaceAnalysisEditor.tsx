import {
  routeAnchorOffset,
  routeDistanceMeters,
  type RouteDocument,
  type RouteEditor,
  type RouteEnrichmentProvider,
  type RouteSpanFact,
} from "@the-mapper/engine";
import { useEffect, useState } from "react";

export function SurfaceAnalysisEditor({
  available = true,
  editor,
  error,
  facts,
  hasManualGeometry,
  onAnalyze,
  onVisibilityChange,
  provider,
  route,
  status,
  visible,
}: Readonly<{
  available?: boolean;
  editor: RouteEditor;
  error?: string;
  facts?: readonly RouteSpanFact[];
  hasManualGeometry: boolean;
  onAnalyze(): void;
  onVisibilityChange(visible: boolean): void;
  provider: RouteEnrichmentProvider;
  route: RouteDocument;
  status: "idle" | "running";
  visible: boolean;
}>) {
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setAdded(false);
  }, [facts]);

  const unpaved = facts?.filter(isUnpavedSurfaceFact) ?? [];

  function addToRoute() {
    let annotationTypeId = route.annotationTypes.find(({ label }) => label === "Unpaved")?.id;
    if (!annotationTypeId) {
      const document = editor.execute({
        type: "annotationType.add",
        label: "Unpaved",
        color: "#a16207",
      });
      annotationTypeId = document.annotationTypes.at(-1)?.id;
    }
    if (!annotationTypeId) return;
    editor.executeAll(unpaved.map((fact) => ({
      type: "section.addRange" as const,
      start: fact.start,
      end: fact.end,
      annotationTypeId,
      name: surfaceLabel(String(fact.value)),
      style: { color: "#a16207", width: 6, opacity: 0.9 },
    })));
    setAdded(true);
  }

  return (
    <details className="control-group">
      <summary>Surface detection <small>{!available ? "Unavailable" : facts ? `${unpaved.length} unpaved spans` : provider.id}</small></summary>
      <div className="control-body">
        <p className="control-hint">
          {available
            ? "Matches the finished route to mapped road surfaces. Missing or stale map data remains unknown."
            : facts
              ? "New surface checks aren’t available yet. You can still view the saved results."
              : "Surface detection isn’t enabled yet. Unchecked surfaces remain unknown."}
        </p>
        <button
          type="button"
          disabled={!available || route.segments.length === 0 || status === "running" || hasManualGeometry}
          onClick={onAnalyze}
        >
          {status === "running" ? "Checking surfaces…" : facts ? "Check surfaces again" : "Check surfaces"}
        </button>
        {hasManualGeometry && (
          <p className="control-hint">Manual segments have no trustworthy mapped-surface attribution.</p>
        )}
        <label className="check-row">
          <input
            type="checkbox"
            checked={visible}
            disabled={!facts}
            onChange={(event) => onVisibilityChange(event.target.checked)}
          />
          Show unpaved texture on map
        </label>
        {facts && (
          <>
            <dl className="surface-summary">
              {surfaceTotals(route, facts).map(({ label, meters }) => (
                <div key={label}><dt>{label}</dt><dd>{formatDistance(meters)}</dd></div>
              ))}
            </dl>
            <p className="control-hint">
              {unpaved.length > 0
                ? "The map is now surface-colored; dotted spans are mapped as unpaved."
                : "The map is now surface-colored. No mapped unpaved spans were returned, which does not prove every road is paved."}
            </p>
            <button type="button" disabled={unpaved.length === 0 || added} onClick={addToRoute}>
              {added ? "Added to active route" : "Add unpaved spans as sections"}
            </button>
          </>
        )}
        {available && error && <p className="notice is-error" role="alert">Surface detection failed: {error}</p>}
      </div>
    </details>
  );
}

export function isUnpavedSurfaceFact(fact: RouteSpanFact) {
  return fact.data?.unpaved === true
    || ["compacted", "dirt", "gravel", "path", "impassable", "unpaved"].includes(String(fact.value));
}

function surfaceTotals(route: RouteDocument, facts: readonly RouteSpanFact[]) {
  const total = routeDistanceMeters(route);
  const meters = new Map<string, number>();
  for (const fact of facts) {
    const start = routeAnchorOffset(route, fact.start);
    const end = routeAnchorOffset(route, fact.end);
    if (start === undefined || end === undefined) continue;
    const label = surfaceLabel(String(fact.value));
    meters.set(label, (meters.get(label) ?? 0) + Math.max(0, end - start) * total);
  }
  return [...meters].map(([label, value]) => ({ label, meters: value })).sort((left, right) => right.meters - left.meters);
}

export function surfaceLabel(value: string) {
  return value.split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

function formatDistance(meters: number) {
  return meters < 1_000 ? `${Math.round(meters)} m` : `${(meters / 1_000).toFixed(1)} km`;
}
