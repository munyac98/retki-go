import type { Coordinate } from "../geo/coordinate.js";
import type { LineStringGeometry } from "../document/geometry.js";

export type RoutingCapabilities = Readonly<{
  alternatives?: boolean;
  elevation?: boolean;
  maximumWaypoints?: number;
}>;

export type RoutingRequest = Readonly<{
  waypoints: readonly Coordinate[];
  profileId?: string;
  alternatives?: number;
  options?: Readonly<Record<string, unknown>>;
}>;

export type RouteCandidate = Readonly<{
  geometry: LineStringGeometry;
  distanceMeters?: number;
  durationSeconds?: number;
  elevations?: readonly number[];
  legs: readonly RouteLeg[];
}>;

export type RouteLeg = Readonly<{
  geometry: LineStringGeometry;
  distanceMeters?: number;
  durationSeconds?: number;
  elevations?: readonly number[];
}>;

export type RoutingResult = Readonly<{
  routes: readonly RouteCandidate[];
}>;

export type RoutingContext = Readonly<{
  signal?: AbortSignal;
}>;

export interface RoutingProvider {
  readonly id: string;
  readonly capabilities: RoutingCapabilities;

  route(request: RoutingRequest, context?: RoutingContext): Promise<RoutingResult>;
}
