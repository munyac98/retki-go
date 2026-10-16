import type { Coordinate } from "../geo/coordinate.js";

export type GeocodingRequest = Readonly<{
  query: string;
  limit?: number;
  proximity?: Coordinate;
}>;

export type GeocodingResult = Readonly<{
  id: string;
  label: string;
  coordinate: Coordinate;
}>;

export type GeocodingContext = Readonly<{
  signal?: AbortSignal;
}>;

export interface GeocodingProvider {
  readonly id: string;

  search(
    request: GeocodingRequest,
    context?: GeocodingContext,
  ): Promise<readonly GeocodingResult[]>;
}
