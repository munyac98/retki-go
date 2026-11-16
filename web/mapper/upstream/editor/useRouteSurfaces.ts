import { useEffect, useMemo, useRef, useState } from "react";
import type { RouteDocument, RouteEnrichmentProvider, RoutePlanner, RouteSpanFact } from "@the-mapper/engine";
import { geometryKey, savedSurfaceFacts, routedSurfaceFacts, routedSurfaceReport } from "../../surfaces";

/** Owns surface request cancellation, provider throttling and geometry-scoped results. */
export function useRouteSurfaces({ route, enrichmentProvider, surfaceAnalysisAvailable, plannerStatus, hasUnroutedWaypoints }: Readonly<{
  route: RouteDocument;
  enrichmentProvider: RouteEnrichmentProvider;
  surfaceAnalysisAvailable: boolean;
  plannerStatus: RoutePlanner["state"]["status"];
  hasUnroutedWaypoints: boolean;
}>) {
  const hasManualGeometry = route.segments.some(({ source }) => source?.providerId === "manual");
  const [checkedSurface, setCheckedSurface] = useState<Readonly<{
    shape: string;
    variant: string;
    facts: readonly RouteSpanFact[];
  }>>();
  const surfaceShape = geometryKey(route);
  const surfaceVariant = route.activeVariantId || "primary";
  const surfaceFacts = useMemo(() => {
    if (!surfaceAnalysisAvailable) return undefined;
    return savedSurfaceFacts(route) ?? routedSurfaceFacts(route)
      ?? (checkedSurface?.shape === surfaceShape && checkedSurface.variant === surfaceVariant
        ? checkedSurface.facts : undefined);
  }, [route.segments, route.extensions, route.activeVariantId, checkedSurface, surfaceAnalysisAvailable]);
  const surfaceRequest = useRef<AbortController | undefined>(undefined);
  const automaticSurfaceAttempt = useRef<string | undefined>(undefined);
  const lastAutomaticSurfaceStart = useRef(0);

  useEffect(() => {
    surfaceRequest.current?.abort();
    const saved = savedSurfaceFacts(route);
    const key = `${route.activeVariantId || 'primary'}:${geometryKey(route)}`;
    if (!surfaceAnalysisAvailable || hasManualGeometry || !route.segments.length || saved
      || plannerStatus === "routing" || plannerStatus === "error"
      || hasUnroutedWaypoints || automaticSurfaceAttempt.current === key) return;
    // One background attempt after editing settles. Failures wait for a
    // new shape; edits/unmount cancel both the timer and stale request.
    const nativeComplete = routedSurfaceReport(route)?.complete;
    const timer = setTimeout(() => {
      if (!nativeComplete) lastAutomaticSurfaceStart.current = Date.now();
      void analyzeSurfaces().then(completed => { if (completed) automaticSurfaceAttempt.current = key; });
    }, nativeComplete ? 0 : Math.max(2000, 15000 - (Date.now() - lastAutomaticSurfaceStart.current)));
    return () => { clearTimeout(timer); surfaceRequest.current?.abort(); };
  }, [enrichmentProvider, surfaceAnalysisAvailable, hasManualGeometry, hasUnroutedWaypoints, plannerStatus, surfaceShape, surfaceVariant]);

  async function analyzeSurfaces() {
    if (!surfaceAnalysisAvailable) return false;
    surfaceRequest.current?.abort();
    const request = new AbortController();
    surfaceRequest.current = request;
    try {
      const result = await enrichmentProvider.enrich(route, { signal: request.signal });
      if (request.signal.aborted) return false;
      setCheckedSurface({
        shape: geometryKey(route),
        variant: route.activeVariantId || "primary",
        facts: result.facts.filter((fact): fact is RouteSpanFact => (
          fact.kind === "span" && fact.category === "surface"
        )),
      });
    } catch {
      // Keep existing evidence; failed background checks leave unknown coverage.
    } finally {
      if (surfaceRequest.current === request) {
        surfaceRequest.current = undefined;
      }
    }
    return !request.signal.aborted;
  }

  return surfaceFacts;
}
