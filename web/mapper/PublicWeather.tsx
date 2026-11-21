import {useEffect, useMemo} from 'react';
import type {RouteDocument} from '@the-mapper/engine';
import {WeatherSummary} from './RidePlan';
import {currentForecast, readWeatherPlan} from './saved-weather';
import {mountWindCompass} from './wind-compass';

/** Show the creator's saved forecast; public visits never request a new forecast. */
export function PublicWeather({route, rideType, map}: Readonly<{route: RouteDocument; rideType: string; map: any}>) {
  const plan = useMemo(() => readWeatherPlan(route), [route]);
  const forecast = useMemo(() => plan && currentForecast(route, plan, rideType), [route, plan, rideType]);
  useEffect(() => {
    if (map && forecast && plan?.showWind) return mountWindCompass(map, forecast.points);
  }, [map, forecast, plan?.showWind]);
  if (!plan || !forecast) return null;
  return <details className="public-route-weather">
    <summary>Wind &amp; weather <span>{new Date(plan.start).toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'})}</span></summary>
    <WeatherSummary weather={forecast} />
    <p className="control-hint">Saved forecast · checked {new Date(forecast.checkedAt).toLocaleString()}. Conditions may change.</p>
  </details>;
}
