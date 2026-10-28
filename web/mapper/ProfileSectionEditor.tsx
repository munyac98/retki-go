import type {Map} from 'mapbox-gl';
import {createRangeHighlight} from './range-highlight';
import { useEffect, useState } from 'react';
import type { ElevationAnalysis } from './elevation-range';
import { lineDistanceMeters, routeOffsetAnchor, sliceLine, type RouteDocument, type RouteEditor } from '@the-mapper/engine';
import {circuitSections,setCircuitSections,circuitPlan} from './circuit';

const distanceText = (metres:number) => String(Number((metres / 1000).toFixed(3)));

export function profileDistance(document: RouteDocument) {
  return document.segments.reduce((sum, segment) => sum + lineDistanceMeters(segment.geometry), 0);
}

export function ProfileSectionEditor({ analysis, document, editor, range, getMap, onRangeChange, onClose, onAdded, purpose='section',circuitId,pickingCircuit=false,circuitPickError='',onPickCircuit }: {
  purpose?:'section'|'circuit';circuitId?:string;
  pickingCircuit?:boolean;circuitPickError?:string;onPickCircuit?():void;
  analysis: ElevationAnalysis | null;
  document: RouteDocument;
  editor: RouteEditor;
  range: readonly [number, number];
  getMap():Map|null;
  onRangeChange(start: number | null, end: number | null): void;
  onClose(): void;
  onAdded(): void;
}) {
  useEffect(()=>{
    if(purpose!=='circuit')window.document.querySelector<HTMLInputElement>('.retki-range-editor input')?.focus();
    return()=>{requestAnimationFrame(()=>{if(window.document.activeElement===window.document.body)window.document.querySelector<HTMLButtonElement>('[aria-label="Select section"]')?.focus();});};
  },[]);
  const total = profileDistance(document);
  const [from, setFrom] = useState(distanceText(range[0] * total));
  const [to, setTo] = useState(distanceText(range[1] * total));
  const [type, setType] = useState(document.annotationTypes[0]?.id ?? '');
  const circuit=circuitSections(document).find(item=>item.id===circuitId);
  const [name, setName] = useState(circuit?.name||'');
  const [laps,setLaps]=useState(String(circuit?.laps||2));
  const [error, setError] = useState('');
  useEffect(() => { setFrom(distanceText(range[0] * total)); setTo(distanceText(range[1] * total)); setError(''); }, [range, total]);
  const startM = Number(from) * 1000, endM = Number(to) * 1000;
  // Display rounds to metres; allow that rounding only at the route endpoint.
  const valid = from.trim() !== '' && to.trim() !== '' && Number.isFinite(startM) && Number.isFinite(endM)
    && startM >= 0 && endM > startM && endM <= total + 0.5 && endM - startM >= 1;
  const stats = valid ? analysis?.range(startM, Math.min(endM,total)) : null;
  const start = valid ? routeOffsetAnchor(document, startM / total) : undefined;
  const end = valid ? routeOffsetAnchor(document, Math.min(endM, total) / total) : undefined;
  useEffect(() => { onRangeChange(valid&&!pickingCircuit ? startM / total : null, valid&&!pickingCircuit ? Math.min(endM, total) / total : null); }, [from, to, total, valid,pickingCircuit]);

  useEffect(() => {
    const map = getMap();
    if (!map) return;
    const id = 'retki-profile-selection';
    const coordinates:[number,number][] = [];
    if (start && end&&!pickingCircuit) {
      const first = document.segments.findIndex(segment => segment.id === start.segmentId);
      const last = document.segments.findIndex(segment => segment.id === end.segmentId);
      for (let index = first; index <= last; index++) {
        const geometry = sliceLine(document.segments[index].geometry, index === first ? start.offset : 0, index === last ? end.offset : 1);
        for (const point of geometry.coordinates) coordinates.push([point.longitude, point.latitude]);
      }
    }
    const highlight=createRangeHighlight(map,id);
    highlight.show(coordinates,'#0f766e');
    return()=>highlight.destroy();
  }, [document.segments, from, to,pickingCircuit]);

  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); onClose(); } };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [onClose]);

  const distanceFields=<>
      <label>From (km)<input type="number" step="0.001" min="0" value={from} onChange={event => { setFrom(event.target.value); setError(''); }} onBlur={()=>{if(from.trim()!==''&&Number.isFinite(startM))setFrom(distanceText(startM));}} /></label>
      <label>To (km)<input type="number" step="0.001" min="0" value={to} onChange={event => { setTo(event.target.value); setError(''); }} onBlur={()=>{if(to.trim()!==''&&Number.isFinite(endM))setTo(distanceText(endM));}} /></label>
  </>;
  return <form className="retki-range-editor" aria-label={purpose==='circuit'?'Circuit range editor':'Elevation section editor'} onSubmit={event => {
    event.preventDefault();
    if (!valid || !start || !end) { setError(`Choose at least 1 metre, within 0–${distanceText(total)} km.`); return; }
    if(purpose==='circuit'){
      const next={id:circuitId||crypto.randomUUID(),name:name.trim()||circuit?.name||`Circuit ${circuitSections(document).length+1}`,start,end,laps:Number(laps)};
      const entries=circuitId?circuitSections(document).map(item=>item.id===circuitId?next:item):[...circuitSections(document),next];
      try{circuitPlan({...document,extensions:{...document.extensions,'retki.circuitSections':{...(document.extensions?.['retki.circuitSections']||{}),[document.activeVariantId||'primary']:entries}}});}
      catch(e){setError((e as Error).message);return;}
      setCircuitSections(editor,document,entries);onAdded();return;
    }
    if (type && !document.annotationTypes.some(item => item.id === type)) { setError('Choose an available section type.'); return; }
    editor.execute({ type: 'section.addRange', start, end, annotationTypeId: type || undefined,
      name: name.trim() || document.annotationTypes.find(item => item.id === type)?.label || 'Route section' });
    onAdded();
  }}>
    <div className="retki-range-heading"><span>{purpose==='circuit'?'Repeat a circuit':'Add a route section'}</span><button type="button" aria-label="Cancel section selection" onClick={onClose}>×</button></div>
    <p>{purpose==='circuit'?pickingCircuit?'Click the point where your route enters and leaves the loop. We’ll select the lap for you.':'The highlighted loop is one lap. Choose the total number of laps; the ride to and from the loop happens once.':'Drag across the elevation profile or enter a distance range.'}</p>
    {purpose==='circuit'&&<button type="button" aria-pressed={pickingCircuit} onClick={onPickCircuit}>{pickingCircuit?'Waiting for a map click…':'Choose a different loop on map'}</button>}
    {circuitPickError&&<p role="alert">{circuitPickError}</p>}
    <div className="retki-range-fields">
      {purpose!=='circuit'&&distanceFields}
      {purpose==='circuit'?<label>Circuit total laps<input aria-label="Circuit total laps" type="number" min="2" max="50" value={laps} onChange={event=>setLaps(event.target.value)}/></label>:<label>Section type<select value={type} onChange={event => setType(event.target.value)}><option value="">No type</option>{document.annotationTypes.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>}
      <label>Name (optional)<input value={name} maxLength={purpose==='circuit'?80:120} onChange={event => setName(event.target.value)} /></label>
    </div>
    {purpose==='circuit'&&!pickingCircuit&&<details className="retki-circuit-adjust"><summary>Adjust lap distances</summary><div className="retki-range-fields">{distanceFields}</div></details>}
    {valid && !pickingCircuit && <div className="retki-range-stats" aria-label="Selected range statistics">
      <span>{String(Number(((endM-startM)/1000).toFixed(3)))} km <small>{purpose==='circuit'?'One lap':'Distance'}</small></span>
      {stats?<><span>↑ {Math.round(stats.ascentM)} m <small>Ascent</small></span><span>↓ {Math.round(stats.descentM)} m <small>Descent</small></span><span>{stats.grade>=0?'+':''}{stats.grade.toFixed(1)}% <small>Average grade</small></span></>:<span className="retki-range-no-height">Elevation unavailable for this range.</span>}
    </div>}
    {error && <p role="alert">{error}</p>}
    <button className="retki-range-add" type="submit" disabled={purpose==='circuit'&&pickingCircuit}>{purpose==='circuit'?circuitId?'Update circuit':'Add circuit':'Add section'}</button>
  </form>;
}
