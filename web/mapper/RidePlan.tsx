import {useEffect, useState} from 'react';
import type {RouteDocument} from '@the-mapper/engine';
import {circuitTotals} from './circuit';
import {DEFAULT_SPEED_KPH, daylight, formatDuration, movingMinutes, rideType as toRideType} from './ride-plan';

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
export function RidePlan({route, rideType}: Readonly<{route: RouteDocument; rideType: string}>) {
  const type = toRideType(rideType);
  const [speed, setSpeed] = useState(() => storedSpeed(type, DEFAULT_SPEED_KPH[type]));
  const [start, setStart] = useState(() => toInputValue(nextFullHour()));
  useEffect(() => { setSpeed(storedSpeed(type, DEFAULT_SPEED_KPH[type])); }, [type]);

  const totals = circuitTotals(route);
  const minutes = movingMinutes(totals.distance, totals.gain ?? 0, speed, type);
  const origin = route.waypoints[0]?.coordinate;
  const startDate = new Date(start);
  const valid = minutes > 0 && !Number.isNaN(startDate.getTime());
  const finish = valid ? new Date(startDate.getTime() + minutes * 60_000) : undefined;
  const light = valid && finish && origin ? daylight(startDate, finish, origin.latitude, origin.longitude) : undefined;

  function changeSpeed(value: string) {
    const next = Number(value);
    if (!(next >= 5 && next <= 60)) return;
    setSpeed(next);
    try { localStorage.setItem(speedKey(type), String(next)); } catch { /* Preference only. */ }
  }

  return (
    <details className="control-group">
      <summary>Ride time{minutes > 0 && <span className="control-summary-value">≈ {formatDuration(minutes)}</span>}</summary>
      <div className="control-body ride-plan">
        {minutes > 0
          ? <p className="ride-plan__estimate"><strong>≈ {formatDuration(minutes)}</strong> moving{totals.laps > 1 ? `, all ${totals.laps} laps` : ''}</p>
          : <p className="control-hint">Add two or more stops to estimate ride time.</p>}
        <label>Average speed on the flat
          <span className="ride-plan__unit"><input type="number" min={5} max={60} step={0.5} value={speed}
            aria-label="Average speed on the flat in km/h" onChange={event => changeSpeed(event.target.value)} /> km/h</span>
        </label>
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
        <p className="control-hint">Moving time only: flat speed plus a climbing allowance for this ride type. Times use your device’s time zone.</p>
      </div>
    </details>
  );
}
