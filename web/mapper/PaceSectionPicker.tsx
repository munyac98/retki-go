import type {PaceSplit} from './pace-comparison';

/** Compare the full route or distances chosen by the viewer. */
export function PaceSectionPicker({options, selection, start, end, maxKm, onChange, onStartChange, onEndChange}: {
 options: readonly PaceSplit[];
 selection: string;
 start: string;
 end: string;
 maxKm: number;
 onChange: (id: string) => void;
 onStartChange: (value: string) => void;
 onEndChange: (value: string) => void;
}) {
 const named = options.filter(option => option.id !== 'all');
 const isNamed = named.some(option => option.id === selection);
 return <fieldset className="pace-section-picker">
  <legend>Compare</legend>
  <div className="pace-section-picker__modes">
   <button type="button" aria-pressed={selection === 'all'} onClick={() => onChange('all')}>Whole route</button>
   <button type="button" aria-pressed={selection === 'custom'} onClick={() => onChange('custom')}>Custom distance</button>
   {named.length > 0 && <button type="button" aria-pressed={isNamed} onClick={() => onChange(isNamed ? selection : named[0].id)}>Saved sections</button>}
  </div>
  {selection === 'custom' && <div className="pace-section-picker__distances">
   <label>Start · km<input aria-label="Comparison start distance" type="number" min="0" max={maxKm} step="any" value={start} onChange={event => onStartChange(event.target.value)}/></label>
   <label>Finish · km<input aria-label="Comparison finish distance" type="number" min="0" max={maxKm} step="any" value={end} onChange={event => onEndChange(event.target.value)}/></label>
  </div>}
  {isNamed && <label>Saved section<select value={selection} onChange={event => onChange(event.target.value)}>{named.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label>}
 </fieldset>;
}
