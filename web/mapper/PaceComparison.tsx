import {PlaybackButtons} from './PlaybackButtons';
import type {PlaybackRepeat} from './cursor-playback';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Map } from 'mapbox-gl';
import { cursorChoices } from './route-cursor';
import { createPaceMarkers } from './pace-markers';
import { createPaceTrack, createPacePlayback, defaultPaceRiders, paceSeconds, paceTime, type PacePoint, type PaceRider, type PaceSplit } from './pace-comparison';
type EditableRider = Omit<PaceRider, 'speedKph'> & {
    speed: string;
};
const noSplits: readonly PaceSplit[] = [];
/** Local what-if comparison. Visitor edits never write to the shared route. */
export function PaceComparison({ points, getMap, splits = noSplits, onStart, onControls, fitPadding, onPlaying }: {
    onPlaying?:(playing:boolean)=>void;
    fitPadding?: () => {
        top: number;
        bottom: number;
        left: number;
        right: number;
    };
    onControls?: (controls: {
        pause(): void;
    } | null) => void;
    points: readonly PacePoint[];
    getMap: () => Map | null;
    splits?: readonly PaceSplit[];
    onStart?: () => void;
}) {
    const [open, setOpen] = useState(false), [playing, setPlaying] = useState(false), [rate, setRate] = useState(2), [selection, setSelection] = useState('all');
    const [riders, setRiders] = useState<readonly EditableRider[]>(() => defaultPaceRiders.map(rider => ({ ...rider, speed: String(rider.speedKph) })));
    const [repeat,setRepeat]=useState<PlaybackRepeat>('once');
    const [sizes, setSizes] = useState<Readonly<Record<string, number>>>({});
    const [elapsed, setElapsed] = useState(0), [error, setError] = useState(''), [reduced, setReduced] = useState(false);
    const track = useMemo(() => createPaceTrack(points), [points]);
    const options = useMemo(() => {
        const result: PaceSplit[] = [{ id: 'all', name: 'Whole route', start: 0, end: 1 }, ...splits];
        for (let start = 0; start < track.total; start += 5000) {
            const end = Math.min(track.total, start + 5000);
            result.push({ id: `km:${start}`, name: `${(start / 1000).toFixed(1)}–${(end / 1000).toFixed(1)} km`, start: start / track.total, end: end / track.total });
        }
        return result;
    }, [track, splits]);
    const selected = options.find(option => option.id === selection) ?? options[0];
    const from = selected.start * track.total, to = selected.end * track.total, distance = to - from;
    const valid = riders.every(rider => rider.name.trim().length > 0 && rider.name.length <= 40 && rider.speed.trim() !== '' && Number.isFinite(Number(rider.speed)) && Number(rider.speed) >= 5 && Number(rider.speed) <= 80);
    const configured = useMemo(() => riders.map(rider => ({ id: rider.id, name: rider.name.trim(), avatar: rider.avatar, speedKph: Number(rider.speed) })), [riders]);
    const active = useRef<{
        player: ReturnType<typeof createPacePlayback>;
        pins: ReturnType<typeof createPaceMarkers>;
        map: Map;
        pause: () => void;
    } | null>(null);
    const rateRef = useRef(rate);
    rateRef.current = rate;
    function clear() {
        const current = active.current;
        active.current = null;
        if (!current) return;
        current.map.off('dragstart', current.pause);
        current.player.destroy();
        current.pins.destroy();
    }
    useEffect(() => { clear(); setElapsed(0); setError(''); return clear; }, [track, configured, from, to, open]);
    useEffect(() => { active.current?.player.setRate(rate); }, [rate]);
    useEffect(() => { active.current?.player.setRepeat(repeat); }, [repeat]);
    useEffect(() => { active.current?.pins.resize(sizes); }, [sizes]);
    useEffect(() => { onControls?.({ pause: () => active.current?.player.pause() }); return () => onControls?.(null); }, [onControls]);
    useEffect(() => {
        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        const motion = () => { setReduced(media.matches); if (media.matches)
            clear(); };
        const hidden = () => { if (document.hidden)
            active.current?.player.pause(); };
        motion();
        media.addEventListener('change', motion);
        document.addEventListener('visibilitychange', hidden);
        return () => { media.removeEventListener('change', motion); document.removeEventListener('visibilitychange', hidden); };
    }, []);
    function play() {
        if (!valid || reduced || distance <= 0)
            return;
        onStart?.();
        if (active.current) {
            active.current.player.play();
            return;
        }
        const map = getMap(), Marker = (window as any).mapboxgl?.Marker;
        if (!map || !Marker) {
            setError('The map is still loading. Try again in a moment.');
            return;
        }
        setError('');
        map.fitBounds(track.bounds(from, to), { padding: fitPadding?.() ?? { top: 128, bottom: 48, left: 32, right: 32 }, maxZoom: 15, duration: 400 });
        const pins = createPaceMarkers(map, configured, (element, offset) => new Marker({ element, offset, anchor: 'bottom' }), false);
        pins.resize(sizes);
        let painted = -Infinity;
        const player = createPacePlayback(track, configured, from, to, (positions, time) => {
            pins.show(positions);
            const now = performance.now();
            if (now - painted > 200 || positions.every(position => position.finished) || time === 0) {
                painted = now;
                setElapsed(time);
            }
        }, value=>{setPlaying(value);onPlaying?.(value);});
        player.setRate(rateRef.current);player.setRepeat(repeat);
        const pause = () => player.pause();
        map.on('dragstart', pause);
        active.current = { player, pins, map, pause };
        player.play();
    }
    function update(id: string, values: Partial<EditableRider>) { setRiders(previous => previous.map(rider => rider.id === id ? { ...rider, ...values } : rider)); }
    const reference = configured[0], baseline = valid && distance > 0 ? paceSeconds(distance, reference.speedKph) : 0;
    return <details className="pace-comparison" open={open} onToggle={event => setOpen(event.currentTarget.open)}>
  <summary>Pace comparison <small>Experiment</small></summary>
  {open && <div className="pace-comparison__body">
   <p>Who gets dropped? Add names and average moving speeds. This comparison stays in your browser.</p>
   <div className="pace-comparison__riders">{riders.map((rider, index) => <div className="pace-comparison__rider" key={rider.id}>
    <div className="pace-comparison__name"><label>Name{index === 0 ? ' (reference)' : ''}<input aria-label={`Rider ${index + 1} name`} maxLength={40} value={rider.name} onChange={event => update(rider.id, { name: event.target.value })}/></label><button type="button" disabled={riders.length <= 2} aria-label={`Remove rider ${index + 1}`} onClick={() => setRiders(previous => previous.length <= 2 ? previous : previous.filter(value => value.id !== rider.id))}>×</button></div>
    <div className="pace-comparison__fields"><label>Speed · km/h<input aria-label={`Rider ${index + 1} speed`} type="number" min="5" max="80" step=".1" value={rider.speed} onChange={event => update(rider.id, { speed: event.target.value })}/></label><label>Marker<select aria-label={`Rider ${index + 1} marker`} value={rider.avatar} onChange={event => update(rider.id, { avatar: event.target.value as PaceRider['avatar'] })}>{cursorChoices.map(choice => <option key={choice.id} value={choice.id}>{choice.label}</option>)}</select></label></div>
    <label className="pace-comparison__size">Marker size <output>{sizes[rider.id] ?? 24} px</output>
     <input aria-label={`Rider ${index + 1} marker size`} type="range" min="16" max="48" step="2" value={sizes[rider.id] ?? 24} onChange={event => setSizes(previous => ({...previous, [rider.id]: Number(event.target.value)}))}/>
    </label>
   </div>)}</div>
   {riders.length < 6 && <button type="button" onClick={() => setRiders(previous => previous.length >= 6 ? previous : [...previous, { id: crypto.randomUUID(), name: `Rider ${previous.length + 1}`, speed: '28', avatar: 'turtle' }])}>Add rider</button>}
   {!valid && <p className="pace-comparison__hint" role="status">Give each rider a name and a speed from 5 to 80 km/h.</p>}
   <label>Compare<select aria-label="Comparison section" value={selected.id} onChange={event => setSelection(event.target.value)}>{options.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label>
   {valid && distance > 0 && <div className="pace-comparison__table"><table><caption>Estimated moving times · {(distance / 1000).toFixed(1)} km</caption><thead><tr><th>Rider</th><th>Time</th><th>Gap</th></tr></thead><tbody>{configured.map(rider => {
                    const time = paceSeconds(distance, rider.speedKph), gap = time - baseline;
                    return <tr key={rider.id}><th scope="row">{rider.name}<small>{rider.speedKph} km/h{elapsed >= time ? ' · Finished' : ''}</small></th><td>{paceTime(time)}</td><td>{Math.abs(gap) < .5 ? '—' : `${gap > 0 ? '+' : '−'}${paceTime(gap)}`}</td></tr>;
                })}</tbody></table></div>}
   <PlaybackButtons subject="comparison" playing={playing} disabled={!valid||distance<=0||reduced} restartDisabled={!active.current} repeat={repeat} onRepeatChange={setRepeat} onPlayPause={()=>{if(playing)active.current?.player.pause();else play();}} onRestart={()=>{active.current?.player.restart();setElapsed(0);}}/>
   <label>Replay speed <output>{rate}×</output><input aria-label="Comparison replay speed" type="range" min=".5" max="16" step=".5" value={rate} onChange={event => setRate(Number(event.target.value))}/></label>
   <p className="pace-comparison__hint">{reduced ? 'Reduced motion is on; times are available without animation.' : `Shared ride clock: ${paceTime(elapsed)}. One replay takes about ${Math.round(60 / rate)} seconds. ${repeat==='loop'?'Repeats until paused.':'Stops after one race.'}`} Gaps are relative to {reference.name || 'the first rider'}; negative means faster. Each rider holds a constant speed—hills, wind, drafting and stops are not modelled.</p>
   {error && <p role="alert">{error}</p>}
  </div>}
 </details>;
}
