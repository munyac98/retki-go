export type Coordinate = Readonly<{
  latitude: number;
  longitude: number;
}>;

export function coordinate(longitude: number, latitude: number): Coordinate {
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new RangeError("Longitude must be between -180 and 180 degrees.");
  }
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw new RangeError("Latitude must be between -90 and 90 degrees.");
  }
  return { latitude, longitude };
}
