import type { RouteExternalReference } from "../document/external-reference.js";
import type { LineStringGeometry } from "../document/geometry.js";
import type { JsonObject } from "../extensions/extension-data.js";

export type ExternalSegment = Readonly<{
  reference: RouteExternalReference;
  name?: string;
  geometry?: LineStringGeometry;
  data?: JsonObject;
}>;

export type ExternalSegmentContext = Readonly<{
  signal?: AbortSignal;
}>;

export interface ExternalSegmentProvider {
  readonly id: string;
  resolve(reference: string, context?: ExternalSegmentContext): Promise<ExternalSegment>;
}
