/** Ride-time and daylight estimates. Pure functions: no DOM, no network.
 *  Keep the speed and climbing constants in step with internal/routes/ride_time.go. */

export type RideType = 'road' | 'gravel' | 'mountain_bike';

/** Typical flat-ground moving speed (km/h) per ride type. */
export const DEFAULT_SPEED_KPH: Record<RideType, number> = { road: 26, gravel: 20, mountain_bike: 13 };

/** Extra minutes per 100 m of climbing: slower bikes and looser ground climb slower. */
const CLIMB_MINUTES_PER_100M: Record<RideType, number> = { road: 4, gravel: 5, mountain_bike: 7 };

export function rideType(value: string): RideType {
  return value === 'gravel' || value === 'mountain_bike' ? value : 'road';
}

/** Moving time in minutes for a distance at a flat speed, plus a climbing allowance. */
export function movingMinutes(distanceMeters: number, gainMeters: number, speedKph: number, type: RideType): number {
  if (!(distanceMeters > 0) || !(speedKph > 0)) return 0;
  const flat = distanceMeters / 1000 / speedKph * 60;
  const climbing = Math.max(0, gainMeters) / 100 * CLIMB_MINUTES_PER_100M[type];
  return Math.round(flat + climbing);
}

export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60), rest = total % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

export type SunTimes = Readonly<{ sunrise: Date; sunset: Date }> | 'polar-day' | 'polar-night';

const RAD = Math.PI / 180;
const toJulian = (date: Date) => date.getTime() / 86_400_000 + 2_440_587.5;
const fromJulian = (julian: number) => new Date((julian - 2_440_587.5) * 86_400_000);

/**
 * Sunrise and sunset for the calendar day containing `day` at a location,
 * using the standard sunrise equation (about a minute of accuracy away from
 * the poles). Longitude is east-positive.
 */
export function sunTimes(day: Date, latitude: number, longitude: number): SunTimes {
  // The calendar day is the local solar date at the route, not the browser's
  // time zone, so a planner abroad still gets that place's sunrise and sunset.
  const solar = new Date(day.getTime() + longitude / 360 * 86_400_000);
  const n = Math.round(toJulian(new Date(Date.UTC(solar.getUTCFullYear(), solar.getUTCMonth(), solar.getUTCDate(), 12))) - 2_451_545);
  const meanSolarNoon = n - longitude / 360;
  const anomaly = (357.5291 + 0.98560028 * meanSolarNoon) % 360;
  const center = 1.9148 * Math.sin(anomaly * RAD) + 0.02 * Math.sin(2 * anomaly * RAD) + 0.0003 * Math.sin(3 * anomaly * RAD);
  const eclipticLongitude = (anomaly + center + 180 + 102.9372) % 360;
  const transit = 2_451_545 + meanSolarNoon + 0.0053 * Math.sin(anomaly * RAD) - 0.0069 * Math.sin(2 * eclipticLongitude * RAD);
  const declination = Math.asin(Math.sin(eclipticLongitude * RAD) * Math.sin(23.4397 * RAD));
  const cosHourAngle = (Math.sin(-0.833 * RAD) - Math.sin(latitude * RAD) * Math.sin(declination))
    / (Math.cos(latitude * RAD) * Math.cos(declination));
  if (cosHourAngle < -1) return 'polar-day';
  if (cosHourAngle > 1) return 'polar-night';
  const hourAngle = Math.acos(cosHourAngle) / RAD;
  return { sunrise: fromJulian(transit - hourAngle / 360), sunset: fromJulian(transit + hourAngle / 360) };
}

export type DaylightCheck =
  | Readonly<{ kind: 'ok'; minutesToSpare: number; sunset: Date }>
  | Readonly<{ kind: 'after-sunset'; minutesAfter: number; sunset: Date }>
  | Readonly<{ kind: 'before-sunrise'; minutesBefore: number; sunrise: Date }>
  | Readonly<{ kind: 'polar-day' | 'polar-night' }>;

/** Compares a planned ride window with daylight at the start point. */
export function daylight(start: Date, finish: Date, latitude: number, longitude: number): DaylightCheck {
  const sun = sunTimes(start, latitude, longitude);
  if (sun === 'polar-day' || sun === 'polar-night') return { kind: sun };
  const minutes = (ms: number) => Math.round(ms / 60_000);
  if (start < sun.sunrise) return { kind: 'before-sunrise', minutesBefore: minutes(sun.sunrise.getTime() - start.getTime()), sunrise: sun.sunrise };
  if (finish > sun.sunset) return { kind: 'after-sunset', minutesAfter: minutes(finish.getTime() - sun.sunset.getTime()), sunset: sun.sunset };
  return { kind: 'ok', minutesToSpare: minutes(sun.sunset.getTime() - finish.getTime()), sunset: sun.sunset };
}

export type LngLat = Readonly<{ lng: number; lat: number }>;
export type WindForecast = Readonly<{ windSpeedKph: number; windFromDegrees: number }>;
export type WindSection = Readonly<{ startMeters: number; endMeters: number; headwindKph: number; kind: 'head' | 'cross' | 'tail' }>;

const EARTH_RADIUS_M = 6_371_008.8;

export function distanceMeters(a: LngLat, b: LngLat): number {
  const dLat = (b.lat - a.lat) * RAD, dLon = (b.lng - a.lng) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** Initial compass bearing of travel from a to b, degrees clockwise from north. */
export function bearingDegrees(a: LngLat, b: LngLat): number {
  const y = Math.sin((b.lng - a.lng) * RAD) * Math.cos(b.lat * RAD);
  const x = Math.cos(a.lat * RAD) * Math.sin(b.lat * RAD) - Math.sin(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos((b.lng - a.lng) * RAD);
  return (Math.atan2(y, x) / RAD + 360) % 360;
}

/** Wind against the rider (km/h): positive is headwind, negative is tailwind. */
export function headwindKph(wind: WindForecast, travelBearing: number): number {
  return wind.windSpeedKph * Math.cos((wind.windFromDegrees - travelBearing) * RAD);
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const compassPoint = (degrees: number) => COMPASS[Math.round(((degrees % 360) + 360) % 360 / 45) % 8]!;

/** Splits a route into equal sections and returns each section's midpoint and its distance along the route. */
export function sectionMidpoints(points: readonly LngLat[], sections: number): { point: LngLat; meters: number }[] {
  const along = [0];
  for (let index = 1; index < points.length; index++) along.push(along[index - 1]! + distanceMeters(points[index - 1]!, points[index]!));
  const total = along.at(-1) ?? 0;
  const result: { point: LngLat; meters: number }[] = [];
  let cursor = 0;
  for (let section = 0; section < sections; section++) {
    const target = total * (section + 0.5) / sections;
    while (cursor < along.length - 2 && along[cursor + 1]! < target) cursor++;
    const a = points[cursor]!, b = points[cursor + 1] ?? a, span = along[cursor + 1]! - along[cursor]!;
    const t = span > 0 ? (target - along[cursor]!) / span : 0;
    result.push({ point: { lng: a.lng + (b.lng - a.lng) * t, lat: a.lat + (b.lat - a.lat) * t }, meters: target });
  }
  return result;
}

/**
 * Average headwind per section, weighting every piece of the route's actual
 * shape by length, so a winding section isn't judged by its end points.
 */
export function windSections(points: readonly LngLat[], winds: readonly WindForecast[], thresholdKph = 4): WindSection[] {
  const sections = winds.length;
  const along = [0];
  for (let index = 1; index < points.length; index++) along.push(along[index - 1]! + distanceMeters(points[index - 1]!, points[index]!));
  const total = along.at(-1) ?? 0;
  if (!sections || total <= 0) return [];
  const sums = new Array<number>(sections).fill(0), lengths = new Array<number>(sections).fill(0);
  for (let index = 1; index < points.length; index++) {
    const length = along[index]! - along[index - 1]!;
    if (length <= 0) continue;
    const middle = (along[index]! + along[index - 1]!) / 2;
    const section = Math.min(sections - 1, Math.floor(middle / total * sections));
    sums[section]! += headwindKph(winds[section]!, bearingDegrees(points[index - 1]!, points[index]!)) * length;
    lengths[section]! += length;
  }
  return winds.map((_, section) => {
    const headwind = lengths[section]! > 0 ? sums[section]! / lengths[section]! : 0;
    return {
      startMeters: total * section / sections, endMeters: total * (section + 1) / sections, headwindKph: headwind,
      kind: headwind > thresholdKph ? 'head' : headwind < -thresholdKph ? 'tail' : 'cross',
    };
  });
}

/** Prevailing wind across the forecast samples; opposing winds have no useful mean bearing. */
export function summarizeWind(points: readonly WindForecast[]) {
  const speeds = points.map(point => point.windSpeedKph);
  const low = Math.round(Math.min(...speeds)), high = Math.round(Math.max(...speeds));
  const speedLabel = low === high ? `${low} km/h` : `${low}–${high} km/h`;
  const weight = speeds.reduce((sum, speed) => sum + speed, 0);
  if (Math.max(...speeds) < 1) return {fromDegrees: null, label: 'Calm wind', speedLabel};
  const x = points.reduce((sum, point) => sum + Math.sin(point.windFromDegrees * RAD) * point.windSpeedKph, 0);
  const y = points.reduce((sum, point) => sum + Math.cos(point.windFromDegrees * RAD) * point.windSpeedKph, 0);
  if (Math.hypot(x, y) / weight < .5) return {fromDegrees: null, label: 'Variable wind', speedLabel};
  const fromDegrees = (Math.atan2(x, y) / RAD + 360) % 360;
  return {fromDegrees, label: `Wind from ${compassPoint(fromDegrees)}`, speedLabel};
}
