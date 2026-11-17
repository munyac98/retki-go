import type { JsonPrimitive } from "../extensions/extension-data.js";
import type { Coordinate } from "../geo/coordinate.js";

export type LineStringGeometry = Readonly<{
  type: "LineString";
  coordinates: readonly Coordinate[];
}>;

export type WaypointData = Readonly<Record<string, JsonPrimitive | readonly JsonPrimitive[]>>;

export type Waypoint = Readonly<{
  id: string;
  coordinate: Coordinate;
  name?: string;
  data?: WaypointData;
}>;

export type SegmentSource = Readonly<{
  providerId: string;
  profileId?: string;
}>;

export type RouteSegment = Readonly<{
  id: string;
  startWaypointId: string;
  endWaypointId: string;
  geometry: LineStringGeometry;
  source?: SegmentSource;
  distanceMeters?: number;
  durationSeconds?: number;
  elevations?: readonly number[];
}>;
