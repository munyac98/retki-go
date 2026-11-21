import type {RouteDocument} from '@the-mapper/engine';
import {circuitTotals} from './circuit';
import {movingMinutes, rideType as toRideType, windSections} from './ride-plan';
import {flattened} from './route-document';
import {geometryKey} from './surfaces';

export const weatherKey = 'retki.weather';
export type WeatherPoint = Readonly<{time: string; temperatureC: number; precipitationProbability: number; windSpeedKph: number; windGustKph: number; windFromDegrees: number}>;
export type SavedForecast = Readonly<{key: string; checkedAt: string; points: readonly WeatherPoint[]}>;
export type SavedWeatherPlan = Readonly<{start: string; speed: number; showWind: boolean; forecast?: SavedForecast}>;

export function validWeatherPoints(value: unknown): value is readonly WeatherPoint[] {
  return Array.isArray(value) && value.length === 8 && value.every(point => point
    && typeof point.time === 'string' && Number.isFinite(Date.parse(point.time))
    && [point.temperatureC, point.precipitationProbability, point.windSpeedKph, point.windGustKph, point.windFromDegrees].every(Number.isFinite)
    && point.precipitationProbability >= 0 && point.precipitationProbability <= 100
    && point.windSpeedKph >= 0 && point.windGustKph >= 0 && point.windFromDegrees >= 0 && point.windFromDegrees <= 360);
}

export function readWeatherPlan(route: RouteDocument): SavedWeatherPlan | undefined {
  const entry = route.extensions?.[weatherKey]?.[route.activeVariantId || 'primary'] as SavedWeatherPlan | undefined;
  if (!entry || typeof entry.start !== 'string' || !Number.isFinite(Date.parse(entry.start))
    || !Number.isFinite(entry.speed) || entry.speed < 5 || entry.speed > 60 || typeof entry.showWind !== 'boolean') return;
  const forecast = entry.forecast;
  if (forecast && (typeof forecast.key !== 'string' || !Number.isFinite(Date.parse(forecast.checkedAt)) || !validWeatherPoints(forecast.points))) {
    return {start: entry.start, speed: entry.speed, showWind: entry.showWind};
  }
  return entry;
}

export function forecastKey(route: RouteDocument, start: string, speed: number, type: string) {
  const totals = circuitTotals(route);
  const minutes = movingMinutes(totals.distance, totals.gain ?? 0, speed, toRideType(type));
  return `${geometryKey(route)}|${start}|${speed}|${type}|${minutes}`;
}

export function currentForecast(route: RouteDocument, plan: SavedWeatherPlan, type: string) {
  const forecast = plan.forecast;
  if (!forecast || forecast.key !== forecastKey(route, plan.start, plan.speed, type)) return;
  return {...forecast, sections: windSections(flattened(route), forecast.points)};
}
