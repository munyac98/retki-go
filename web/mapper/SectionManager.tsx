import {useEffect, useRef, useState} from 'react';
import {routeAnchorOffset, routeDistanceMeters, type RouteDocument, type RouteEditor} from '@the-mapper/engine';
import {AnnotationTypesEditor} from './upstream/editor/AnnotationTypesEditor';
import {SectionSettings} from './upstream/editor/SectionSettings';

export function SectionManager({document: route, editor, selectedId, onSelect, onAdd, onClose}: Readonly<{
 document: RouteDocument; editor: RouteEditor; selectedId?: string;
 onSelect(id: string | undefined): void; onAdd(): void; onClose(): void;
}>) {
 const close = useRef<HTMLButtonElement>(null);
 const [scope, setScope] = useState<'active' | 'linked'>('active');
 const selected = route.sections.find(section => section.id === selectedId);
 const total = routeDistanceMeters(route);
 useEffect(() => {close.current?.focus();return () => {requestAnimationFrame(() => {
  if(window.document.activeElement === window.document.body)window.document.querySelector<HTMLButtonElement>('[aria-label="Manage sections"]')?.focus();
 });};}, []);
 useEffect(() => setScope('active'), [selectedId]);
 useEffect(() => {
  const escape = (event: KeyboardEvent) => {
   if(event.key === 'Escape' && !event.defaultPrevented && !window.document.querySelector('.retki-color-popover')) {event.preventDefault();onClose();}
  };
  window.addEventListener('keydown', escape);return () => window.removeEventListener('keydown', escape);
 }, [onClose]);
 const distance = (offset: number | undefined) => offset === undefined ? '?' : String(Number((offset * total / 1000).toFixed(2)));
 return <section className="retki-climb-inspector retki-section-manager" aria-label="Route sections">
  <div className="retki-range-heading"><span>Sections <small>{route.sections.length}</small></span><button ref={close} type="button" aria-label="Close sections" onClick={onClose}>×</button></div>
  <p>Select a section to edit its details. Add sections by selecting a distance range in the elevation profile.</p>
  <button type="button" className="retki-section-add" disabled={total < 1} onClick={onAdd}>Add section from profile</button>
  {route.sections.length === 0 ? <p>No sections yet.</p> : <ol aria-label="Saved sections">{route.sections.map((section, index) => <li key={section.id}>
   <button type="button" aria-pressed={section.id === selectedId} onClick={() => onSelect(section.id)}>
    <span>{section.name || `Section ${index + 1}`}<small>{route.annotationTypes.find(type => type.id === section.annotationTypeId)?.label || 'No type'}</small></span>
    <span>{distance(routeAnchorOffset(route, section.start))}–{distance(routeAnchorOffset(route, section.end))} km</span>
   </button>
  </li>)}</ol>}
  {selected && <SectionSettings key={selected.id} editor={editor} route={route} section={selected} scope={scope} onScopeChange={setScope} onClose={() => onSelect(undefined)}/>}
  <AnnotationTypesEditor editor={editor} route={route}/>
 </section>;
}
