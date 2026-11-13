import {useEffect, useState, useSyncExternalStore} from 'react';

/** Counts routing requests in flight so the UI can show that a leg is being routed. */
let inFlight = 0;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());

export async function trackRouting<T>(work: Promise<T>): Promise<T> {
  inFlight++; notify();
  try { return await work; }
  finally { inFlight--; notify(); }
}

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

/** True while routing runs for longer than `delayMs`, so quick responses don't flicker. */
export function useRoutingPending(delayMs = 150): boolean {
  const busy = useSyncExternalStore(subscribe, () => inFlight > 0, () => false);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!busy) { setShown(false); return; }
    const timer = window.setTimeout(() => setShown(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [busy, delayMs]);
  return shown;
}
