import type { RouteDocument } from "../document/route-document.js";
import type { RouteAnchor } from "../document/style.js";
import type { JsonObject, JsonValue } from "../extensions/extension-data.js";

type RouteFactBase = Readonly<{
  id: string;
  category: string;
  value: JsonValue;
  confidence?: number;
  data?: JsonObject;
}>;

export type RoutePointFact = RouteFactBase & Readonly<{
  kind: "point";
  anchor: RouteAnchor;
}>;

export type RouteSpanFact = RouteFactBase & Readonly<{
  kind: "span";
  start: RouteAnchor;
  end: RouteAnchor;
}>;

export type RouteFact = RoutePointFact | RouteSpanFact;

export type RouteEnrichmentResult = Readonly<{
  facts: readonly RouteFact[];
}>;

export type RouteEnrichmentContext = Readonly<{
  signal?: AbortSignal;
}>;

export interface RouteEnrichmentProvider {
  readonly id: string;
  enrich(
    document: RouteDocument,
    context?: RouteEnrichmentContext,
  ): Promise<RouteEnrichmentResult>;
}
