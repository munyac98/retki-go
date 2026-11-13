import {useEffect, useMemo, useRef, useState} from 'react';
import type {RouteDocument} from '@the-mapper/engine';
import {circuitTotals} from './circuit';
import {DEFAULT_SPEED_KPH, compassPoint, daylight, formatDuration, movingMinutes, rideType as toRideType, sectionMidpoints, windSections, type WindSection} from './ride-plan';
import {flattened} from './route-document';
import {geometryKey} from './surfaces';

const WEATHER_SECTIONS = 8;
type WeatherPoint = Readonly<{time: string; temperatureC: number; precipitationProbability: number; windSpeedKph: number; windGustKph: number; windFromDegrees: number}>;
type Weather = Readonly<{key: string; points: readonly WeatherPoint[]; sections: readonly WindSection[]}>;
const SECTION_LABEL = {head: 'Headwind', cross: 'Crosswind or light', tail: 'Tailwind'} as const;

const speedKey = (type: string) => `retki.plan.speed.${type}`;
const pad = (value: number) => String(value).padStart(2, '0');
const toInputValue = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
const clock = (date: Date) => date.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});

function nextFullHour() {
  const date = new Date();
  date.setHours(date.getHours() + 1, 0, 0, 0);
  return date;
}

function storedSpeed(type: string, fallback: number) {
  try {
    const value = Number(localStorage.getItem(speedKey(type)));
    return value >= 5 && value <= 60 ? value : fallback;
  } catch { return fallback; }
}

/** Estimated moving time, finish time and daylight for the active variant, including laps. */
export function RidePlan({route, rideType, api, getMap, markersVisible = true}: Readonly<{markersVisible?: boolean; route: RouteDocument; rideType: string; api: string; getMap?(): any}>) {
  const type = toRideType(rideType);
  const [speed, setSpeed] = useState(() => storedSpeed(type, DEFAULT_SPEED_KPH[type]));
  const [speedInput, setSpeedInput] = useState(() => String(storedSpeed(type, DEFAULT_SPEED_KPH[type])));
  const [showWind, setShowWind] = useState(true);
  const [start, setStart] = useState(() => toInputValue(nextFullHour()));
  useEffect(() => { const next = storedSpeed(type, DEFAULT_SPEED_KPH[type]); setSpeed(next); setSpeedInput(String(next)); }, [type]);
  const [weather, setWeather] = useState<Weather>();
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');

  // Route totals walk every coordinate; recompute only when the route itself changes.
  const totals = useMemo(() => circuitTotals(route), [route]);
  const minutes = movingMinutes(totals.distance, totals.gain ?? 0, speed, type);
  const origin = route.waypoints[0]?.coordinate;
  const startDate = new Date(start);
  const valid = minutes > 0 && !Number.isNaN(startDate.getTime());
  const finish = valid ? new Date(startDate.getTime() + minutes * 60_000) : undefined;
  const light = valid && finish && origin ? daylight(startDate, finish, origin.latitude, origin.longitude) : undefined;

  const weatherKey = `${route.segments.length ? geometryKey(route) : ''}|${start}|${speed}`;
  const currentWeather = weather?.key === weatherKey ? weather : undefined;
  const weatherRequest = useRef<AbortController | undefined>(undefined);
  useEffect(() => {
    setWeatherLoading(false);
    setWeatherError('');
    return () => weatherRequest.current?.abort();
  }, [weatherKey]);

  useEffect(() => {
    const map = getMap?.(), Marker = (window as any).mapboxgl?.Marker;
    if (!markersVisible || !map || !Marker || !currentWeather || !showWind) return;
    const locations = sectionMidpoints(flattened(route), WEATHER_SECTIONS);
    const markers = currentWeather.points.flatMap((forecast, index) => {
      const location = locations[index]?.point;
      if (!location) return [];
      const element = document.createElement('div');
      element.className = 'retki-wind-marker';
      element.addEventListener('click', event => event.stopPropagation());
      element.title = `Wind from ${compassPoint(forecast.windFromDegrees)} · ${Math.round(forecast.windSpeedKph)} km/h`;
      element.setAttribute('role', 'img'); element.setAttribute('aria-label', element.title);
      // The unrotated gust flows east; meteorological bearings describe its source.
      element.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 10h15a4 4 0 1 0-4-4M3 16h25m-4-4 4 4-4 4M3 22h12a4 4 0 1 1-4 4"/></svg>';
      return [new Marker({element, rotation: forecast.windFromDegrees + 90, rotationAlignment: 'map'})
        .setLngLat([location.lng, location.lat]).addTo(map)];
    });
    return () => markers.forEach(marker => marker.remove());
  }, [currentWeather, showWind, markersVisible, route.segments, getMap]);

  async function checkWeather() {
    if (!valid) return;
    weatherRequest.current?.abort();
    const request = new AbortController();
    weatherRequest.current = request;
    setWeatherLoading(true); setWeatherError('');
    try {
      const points = flattened(route);
      // Each section's forecast is for the time the rider is expected to reach its middle.
      // Sections are equal, so section i is reached (i + ½) / n of the way through the ride.
      const samples = sectionMidpoints(points, WEATHER_SECTIONS).map(({point}, index) => ({
        latitude: point.lat, longitude: point.lng,
        time: new Date(startDate.getTime() + minutes * 60_000 * (index + 0.5) / WEATHER_SECTIONS).toISOString(),
      }));
      const response = await fetch(`${api}/weather`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({samples}), signal: AbortSignal.any([request.signal, AbortSignal.timeout(30_000)])});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'The forecast couldn’t be loaded. Try again.');
      if (request.signal.aborted) return;
      if (!Array.isArray(result.points) || result.points.length !== samples.length || result.points.some((point: WeatherPoint) => !point || ![point.temperatureC, point.precipitationProbability, point.windSpeedKph, point.windGustKph, point.windFromDegrees].every(Number.isFinite))) {
        throw new Error('The forecast response was incomplete. Try again.');
      }
      setWeather({key: weatherKey, points: result.points, sections: windSections(points, result.points)});
    } catch (error) {
      if (!request.signal.aborted) setWeatherError(error instanceof Error ? error.message : String(error));
    } finally {
      if (!request.signal.aborted) setWeatherLoading(false);
    }
  }

  function changeSpeed(value: string) {
    setSpeedInput(value);
    const next = Number(value);
    if (!value.trim() || !(next >= 5 && next <= 60)) return;
    setSpeed(next);
    try { localStorage.setItem(speedKey(type), String(next)); } catch { /* Preference only. */ }
  }

  return (
    <details className="control-group">
      <summary>Ride time{minutes > 0 && <span className="control-summary-value">≈ {formatDuration(minutes)}</span>}</summary>
      <div className="control-body ride-plan">
        <div className="ride-plan__pace">
          {minutes > 0
            ? <p className="ride-plan__estimate"><strong>≈ {formatDuration(minutes)}</strong> moving{totals.laps > 1 ? `, all ${totals.laps} laps` : ''}</p>
            : <p className="control-hint">Add two or more stops to estimate ride time.</p>}
          <label className="ride-plan__speed" title="Average speed on the flat">Flat speed
            <span className="ride-plan__unit"><input type="number" min={5} max={60} step={0.5} value={speedInput}
              aria-label="Average speed on the flat in km/h" onChange={event => changeSpeed(event.target.value)} onBlur={() => setSpeedInput(String(speed))} /> km/h</span>
          </label>
        </div>
        <label>Start
          <input type="datetime-local" value={start} onChange={event => setStart(event.target.value)} />
        </label>
        {finish && light && (
          <>
            <p className="ride-plan__finish">
              Finish around <strong>{clock(finish)}</strong>
              {'sunset' in light && <> · sunset {clock(light.sunset)}</>}
            </p>
            {light.kind === 'after-sunset' && <p className="ride-plan__warning" role="status">Finishes {formatDuration(light.minutesAfter)} after sunset. Bring lights or start earlier.</p>}
            {light.kind === 'before-sunrise' && <p className="ride-plan__warning" role="status">Starts {formatDuration(light.minutesBefore)} before sunrise ({clock(light.sunrise)}). Bring lights.</p>}
            {light.kind === 'polar-night' && <p className="ride-plan__warning" role="status">The sun doesn’t rise here on this date.</p>}
          </>
        )}
        {valid && (
          <div className="ride-weather">
            {weather && !currentWeather && <p className="control-hint">The route, start or speed changed since the last forecast.</p>}
            <button type="button" disabled={weatherLoading} aria-busy={weatherLoading} onClick={() => void checkWeather()}>
              {weatherLoading ? 'Checking…' : currentWeather ? 'Check again' : 'Check wind & weather'}
            </button>
            {weatherError && <p role="alert">{weatherError}</p>}
            {currentWeather && <>
              <WeatherSummary weather={currentWeather} />
              {getMap && <label className="wind-map-toggle"><input type="checkbox" checked={showWind} onChange={event => setShowWind(event.target.checked)} />Show wind on map</label>}
              {getMap && showWind && markersVisible && <p className="control-hint">Wind symbols point where the wind is blowing. Hover for its source and speed.</p>}
            </>}
          </div>
        )}
      </div>
    </details>
  );
}

function WeatherSummary({weather}: Readonly<{weather: Weather}>) {
  const {points, sections} = weather;
  const speeds = points.map(p => p.windSpeedKph), temps = points.map(p => p.temperatureC);
  const gust = Math.max(...points.map(p => p.windGustKph));
  const rain = Math.max(...points.map(p => p.precipitationProbability));
  const total = sections.at(-1)?.endMeters ?? 0;
  const share = (kind: WindSection['kind']) => total > 0 ? Math.round(sections.filter(s => s.kind === kind).reduce((sum, s) => sum + s.endMeters - s.startMeters, 0) / total * 100) : 0;
  const range = (values: number[], unit: string) => {
    const low = Math.round(Math.min(...values)), high = Math.round(Math.max(...values));
    return low === high ? `${low}${unit}` : `${low}–${high}${unit}`;
  };
  // The prevailing direction is the circular mean of the forecasts.
  const x = points.reduce((sum, p) => sum + Math.sin(p.windFromDegrees * Math.PI / 180), 0);
  const y = points.reduce((sum, p) => sum + Math.cos(p.windFromDegrees * Math.PI / 180), 0);
  const from = compassPoint(Math.atan2(x, y) * 180 / Math.PI);
  const head = share('head'), tail = share('tail');
  return (
    <div className="ride-weather__result">
      <ol className="ride-weather__strip" aria-label="Wind along the route">
        {sections.map((section, index) => (
          <li key={index} className={`ride-weather__section ride-weather__section--${section.kind}`}
            title={`${(section.startMeters / 1000).toFixed(1)}–${(section.endMeters / 1000).toFixed(1)} km: ${SECTION_LABEL[section.kind].toLowerCase()} ${Math.abs(Math.round(section.headwindKph))} km/h`}>
            <span className="visually-hidden">{`${(section.startMeters / 1000).toFixed(1)} to ${(section.endMeters / 1000).toFixed(1)} km: ${SECTION_LABEL[section.kind]}`}</span>
          </li>
        ))}
      </ol>
      <p className="ride-weather__legend">
        <span className="ride-weather__key ride-weather__key--head">Headwind {head}%</span>
        <span className="ride-weather__key ride-weather__key--tail">Tailwind {tail}%</span>
      </p>
      <p className="ride-weather__line">Wind <strong>{range(speeds, ' km/h')}</strong> from {from}{gust > 0 && <>, gusts to {Math.round(gust)}</>}</p>
      <p className="ride-weather__line"><strong>{range(temps, ' °C')}</strong> · rain chance up to {rain}%</p>
      <p className="control-hint">Forecast by Open-Meteo for when you’d reach each part of the route.</p>
    </div>
  );
}
