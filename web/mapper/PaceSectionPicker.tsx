import type {PaceSplit} from './pace-comparison';

/** Fixed-size navigation instead of a menu that grows with route distance. */
export function PaceSectionPicker({options, selected, onChange}: {
 options: readonly PaceSplit[];
 selected: PaceSplit;
 onChange: (id: string) => void;
}) {
 const sections = options.filter(option => option.id.startsWith('km:'));
 const named = options.filter(option => option.id !== 'all' && !option.id.startsWith('km:'));
 const index = sections.findIndex(option => option.id === selected.id);
 const isNamed = named.some(option => option.id === selected.id);
 return <fieldset className="pace-section-picker">
  <legend>Compare</legend>
  <div className="pace-section-picker__modes">
   <button type="button" aria-pressed={selected.id === 'all'} onClick={() => onChange('all')}>Whole route</button>
   {sections.length > 0 && <button type="button" aria-pressed={index >= 0} onClick={() => onChange(sections[Math.max(index, 0)].id)}>5 km sections</button>}
   {named.length > 0 && <button type="button" aria-pressed={isNamed} onClick={() => onChange(isNamed ? selected.id : named[0].id)}>Saved sections</button>}
  </div>
  {index >= 0 && <div className="pace-section-picker__range"><div className="pace-section-picker__navigation">
   <button type="button" aria-label="Previous comparison section" title="Previous section" disabled={index === 0} onClick={() => onChange(sections[index - 1].id)}>‹</button>
   <output aria-live="polite"><strong>{selected.name}</strong><span>Section {index + 1} of {sections.length}</span></output>
   <button type="button" aria-label="Next comparison section" title="Next section" disabled={index === sections.length - 1} onClick={() => onChange(sections[index + 1].id)}>›</button>
  </div><input type="range" aria-label="Comparison section number" aria-valuetext={selected.name} min="0" max={sections.length - 1} step="1" value={index} onChange={event => onChange(sections[Number(event.target.value)].id)}/></div>}
  {isNamed && <label>Saved section<select value={selected.id} onChange={event => onChange(event.target.value)}>{named.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label>}
 </fieldset>;
}
