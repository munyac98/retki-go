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
