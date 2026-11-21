import {createPortal} from 'react-dom';
import {PaceSectionPicker} from './PaceSectionPicker';
import {PlaybackButtons} from './PlaybackButtons';
import type {PlaybackRepeat} from './cursor-playback';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Map } from 'mapbox-gl';
import {cursorArtwork} from './route-cursor';
import {PaceRiderAppearance} from './PaceRiderAppearance';
import {usePaceImages} from './use-pace-images';
import { createPaceMarkers } from './pace-markers';
import { createPaceTrack, createPacePlayback, defaultPaceRiders, paceSeconds, paceTime, type PacePoint, type PaceRider, type PaceSplit } from './pace-comparison';
type EditableRider = Omit<PaceRider, 'speedKph'> & {
    speed: string;
};
const noSplits: readonly PaceSplit[] = [];
/** Local what-if comparison. Visitor edits never write to the shared route. */
export function PaceComparison({ points, getMap, splits = noSplits, onStart, onControls, fitPadding, onPlaying, enabled=true, controlsHost, onEditRiders }: {
    controlsHost?:HTMLElement;
    onEditRiders?:()=>void;
    enabled?:boolean;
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
    const [appearance,setAppearance]=useState<string|null>(null);
    const {images,replace:replaceImage}=usePaceImages(riders);
    const [repeat,setRepeat]=useState<PlaybackRepeat>('once');
    const [sizes, setSizes] = useState<Readonly<Record<string, number>>>({});
    const [elapsed, setElapsed] = useState(0), [error, setError] = useState(''), [reduced, setReduced] = useState(false);
    const track = useMemo(() => createPaceTrack(points), [points]);
    const maxKm = Number((track.total / 1000).toFixed(3));
    const [startKm,setStartKm]=useState('0'),[endKm,setEndKm]=useState(String(maxKm));
    useEffect(()=>{setStartKm('0');setEndKm(String(maxKm));setSelection('all');},[track]);
    const options:readonly PaceSplit[] = [{ id: 'all', name: 'Whole route', start: 0, end: 1 }, ...splits];
    const custom = selection === 'custom';
    const start = Number(startKm), end = Number(endKm);
    const rangeValid = !custom || (startKm.trim() !== '' && endKm.trim() !== '' && Number.isFinite(start) && Number.isFinite(end) && start >= 0 && end > start && end <= maxKm && start * 1000 < track.total);
    const selected = custom ? {id:'custom',name:`${startKm}–${endKm} km`,start:0,end:1} : options.find(option => option.id === selection) ?? options[0];
    const from = custom ? start * 1000 : selected.start * track.total;
    const to = custom ? Math.min(end * 1000, track.total) : selected.end * track.total;
    const distance = rangeValid ? to - from : 0;
    const valid = riders.every(rider => rider.name.trim().length > 0 && rider.name.length <= 40 && rider.speed.trim() !== '' && Number.isFinite(Number(rider.speed)) && Number(rider.speed) >= 5 && Number(rider.speed) <= 80);
    const configured = useMemo(() => riders.map(rider => ({ id: rider.id, name: rider.name.trim(), avatar: rider.avatar, speedKph: Number(rider.speed) })), [riders]);
    const active = useRef<{
        player: ReturnType<typeof createPacePlayback>;
        pins: ReturnType<typeof createPaceMarkers>;
    } | null>(null);
    const rateRef = useRef(rate);
    rateRef.current = rate;
    function clear() {
        const current = active.current;
        active.current = null;
        if (!current) return;
        current.player.destroy();
        current.pins.destroy();
    }
    useEffect(() => { clear(); setElapsed(0); setError(''); return clear; }, [track, configured, from, to, open, enabled]);
    useEffect(() => { active.current?.player.setRate(rate); }, [rate]);
    useEffect(() => { active.current?.player.setRepeat(repeat); }, [repeat]);
    useEffect(() => { active.current?.pins.resize(sizes); }, [sizes]);
    useEffect(() => { active.current?.pins.images(images); }, [images]);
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
        if (!enabled || !valid || reduced || distance <= 0)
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
        map.fitBounds(track.bounds(from, to), { padding: fitPadding?.() ?? { top: controlsHost?48:128, bottom: controlsHost?Math.min(96,map.getContainer().clientHeight*.25):48, left: 32, right: 32 }, maxZoom: 15, duration: 400 });
        const pins = createPaceMarkers(map, configured, (element, offset) => new Marker({ element, offset, anchor: 'bottom' }), false);
        pins.resize(sizes);pins.images(images);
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
        active.current = { player, pins };
        player.play();
    }
    function update(id: string, values: Partial<EditableRider>) { setRiders(previous => previous.map(rider => rider.id === id ? { ...rider, ...values } : rider)); }
    const reference = configured[0], baseline = valid && distance > 0 ? paceSeconds(distance, reference.speedKph) : 0;
    function addRider(){
        setRiders(previous=>previous.length>=6?previous:[...previous,{id:crypto.randomUUID(),name:`Rider ${previous.length+1}`,speed:'28',avatar:'turtle'}]);
    }
    function removeRider(id:string){
        setRiders(previous=>previous.length<=2?previous:previous.filter(rider=>rider.id!==id));
    }
    const panel=useRef<HTMLDetailsElement|null>(null);
    const rateControl=<label className="pace-comparison__rate">Replay speed <output>{rate}×</output><input aria-label="Comparison replay speed" type="range" min=".5" max="16" step=".5" value={rate} onChange={event=>setRate(Number(event.target.value))}/></label>;
    const playbackControls=<div className="pace-comparison__playback">
      <PlaybackButtons showRepeat={!controlsHost} subject="comparison" playing={playing} disabled={!valid||distance<=0||reduced} restartDisabled={!active.current} repeat={repeat} onRepeatChange={setRepeat}
        onPlayPause={()=>{if(playing)active.current?.player.pause();else play();}} onRestart={()=>{active.current?.player.restart();setElapsed(0);}}/>
      {!controlsHost&&rateControl}
      <span className="pace-comparison__clock" aria-label={`Ride clock ${paceTime(elapsed)}`}>{!controlsHost&&'Ride clock'}<strong>{paceTime(elapsed)}</strong></span>
    </div>;
    if(!enabled)return null;
    return <details ref={panel} className="pace-comparison" open={open} onToggle={event=>setOpen(event.currentTarget.open)}>
      <summary>Let’s race <small>Experiment</small></summary>
      {open&&<div className="pace-comparison__body">
        <p className="pace-comparison__intro">Set moving speeds in km/h. Click an avatar for custom images.</p>
        <div className="pace-comparison__toolbar">
          <PaceSectionPicker options={options} selection={custom?'custom':selected.id} start={startKm} end={endKm} maxKm={maxKm} onChange={setSelection} onStartChange={setStartKm} onEndChange={setEndKm}/>
          <button type="button" disabled={riders.length>=6} onClick={addRider}>Add rider</button>
        </div>
        <div className="pace-roster">
          <table>
            <caption>Estimated moving times · {(distance/1000).toFixed(1)} km · gaps against {reference.name||'the first rider'}</caption>
            <thead><tr><th scope="col">Rider</th><th scope="col">km/h</th><th scope="col">Time</th><th scope="col">Gap</th><th scope="col"><span className="visually-hidden">Remove</span></th></tr></thead>
            {riders.map((rider,index)=>{
              const image=images[rider.id]??null;
              const speed=Number(rider.speed);
              const time=distance>0&&speed>=5&&speed<=80?paceSeconds(distance,speed):null;
              let gapLabel='—';
              if(time!==null&&baseline>0&&Math.abs(time-baseline)>=.5){
                gapLabel=`${time>baseline?'+':'−'}${paceTime(time-baseline)}`;
              }
              const expanded=appearance===rider.id;
              return <tbody key={rider.id}>
                <tr className="pace-roster__row">
                  <th scope="row"><div className="pace-roster__identity">
                    <button type="button" className="pace-roster__avatar" aria-label={`Rider ${index+1} appearance`} title="Edit marker image and size" aria-controls={`pace-appearance-${rider.id}`} aria-expanded={expanded} onClick={()=>setAppearance(expanded?null:rider.id)}>
                      {image?<img src={image.stillURL} alt="" className={image.circle?'is-circle':''}/>:<span aria-hidden="true" dangerouslySetInnerHTML={{__html:cursorArtwork(rider.avatar,false)}}/>}
                    </button>
                    <div className="pace-roster__name">
                      <input aria-label={`Rider ${index+1} name`} maxLength={40} value={rider.name} placeholder="Rider name" onChange={event=>update(rider.id,{name:event.target.value})}/>
                    </div>
                  </div></th>
                  <td className="pace-roster__speed"><input aria-label={`Rider ${index+1} speed`} type="number" min="5" max="80" step=".1" value={rider.speed} onChange={event=>update(rider.id,{speed:event.target.value})}/></td>
                  <td className="pace-roster__time" data-label="Time"><span>{time===null?'—':paceTime(time)}</span>{time!==null&&elapsed>=time&&<small>Finished</small>}</td>
                  <td className="pace-roster__gap" data-label="Gap">{gapLabel}</td>
                  <td className="pace-roster__remove"><button type="button" disabled={riders.length<=2} aria-label={`Remove rider ${index+1}`} title="Remove rider" onClick={()=>removeRider(rider.id)}>×</button></td>
                </tr>
                <tr id={`pace-appearance-${rider.id}`} className="pace-roster__appearance-row" hidden={!expanded}>
                  <td colSpan={5}>
                    <PaceRiderAppearance index={index} avatar={rider.avatar} image={image} size={sizes[rider.id]??24}
                      onAvatar={avatar=>update(rider.id,{avatar})} onImage={image=>replaceImage(rider.id,image)}
                      onSize={size=>setSizes(previous=>({...previous,[rider.id]:size}))}/>
                  </td>
                </tr>
              </tbody>;
            })}
          </table>
        </div>
        {!rangeValid&&<p className="pace-comparison__hint" role="alert">Choose a start and finish between 0 and {maxKm} km, with the finish after the start.</p>}
        {!valid&&<p className="pace-comparison__hint" role="status">Give each rider a name and a speed from 5 to 80 km/h.</p>}
        {controlsHost?<>
          <button type="button" disabled={!valid||distance<=0||reduced} onClick={play}>Watch comparison on map</button>
          {createPortal(<section className="pace-map-controls pace-comparison" aria-label="Race controls">
            {playbackControls}
            <details className="pace-map-controls__options"><summary aria-label="Comparison options" title="Comparison options">···</summary>
              <div className="pace-map-controls__menu">
                <span>{selected.name}</span>
                {rateControl}
                <label className="pace-map-controls__loop"><input type="checkbox" checked={repeat==='loop'} onChange={event=>setRepeat(event.target.checked?'loop':'once')}/>Loop playback</label>
                <button type="button" onClick={()=>{if(onEditRiders)onEditRiders();else panel.current?.scrollIntoView({block:'center',behavior:reduced?'instant':'smooth'});}}>Edit riders</button>
              </div>
            </details>
            {error&&<p role="alert">{error}</p>}
          </section>,controlsHost)}
        </>:playbackControls}
        <p className="pace-comparison__hint">{reduced?'Reduced motion is on; animation is disabled.':`${repeat==='loop'?'Loops':'Plays once'} in about ${Math.round(60/rate)} seconds.`} Constant speeds; hills, wind, drafting and stops aren’t modelled.</p>
        <p className="pace-comparison__privacy">Names, settings and uploaded images stay on this page. Reloading clears them.</p>
        {error&&<p role="alert">{error}</p>}
      </div>}
    </details>;
}
