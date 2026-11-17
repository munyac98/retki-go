import {STOP_LABEL, type StopKind} from './stop-icons';

export type StopPlace = Readonly<{
 source?:'osm'|'mapbox'; kind: StopKind; name?: string; address?: string; openingHours?: readonly string[];
 latitude: number; longitude: number; distanceAlongMeters: number; offRouteMeters: number;
}>;

export function stopPopupContent(place: StopPlace, disabled: boolean, onAdd: () => void): HTMLElement {
 const element = (tag: string, className: string, text?: string) => {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
 };
 const content = element('div', 'retki-stop-popup');
 content.append(element('span', 'retki-stop-popup__category', STOP_LABEL[place.kind]));
 content.append(element('h3', 'retki-stop-popup__title', place.name || STOP_LABEL[place.kind]));
 if (place.address) content.append(element('p', 'retki-stop-popup__address', place.address));
 const metrics = element('dl', 'retki-stop-popup__metrics');
 for (const [label, value] of [
  ['Along route', `${(place.distanceAlongMeters / 1000).toFixed(1)} km`],
  ['Off route', `${place.offRouteMeters} m`],
 ]) {
  const metric = element('div', 'retki-stop-popup__metric');
  metric.append(element('dt', '', label), element('dd', '', value));
  metrics.append(metric);
 }
 content.append(metrics);
 if (place.openingHours?.length) {
  const hours = element('details', 'retki-stop-popup__hours');
  hours.append(element('summary', '', 'Business hours'));
  const list = element('ul', '');
  for (const line of place.openingHours) list.append(element('li', '', line));
  hours.append(list, element('p', 'retki-stop-popup__hours-note', 'Local business times. Holiday hours may differ.'));
  content.append(hours);
 } else {
  content.append(element('p', 'retki-stop-popup__unavailable', 'Hours unavailable'));
 }
 const add = document.createElement('button');
 add.className = 'retki-stop-popup__add';
 add.type = 'button';
 add.textContent = 'Add to route';
 add.disabled = disabled;
 add.addEventListener('click', event => {event.stopPropagation(); onAdd();});
 content.append(add);
 content.addEventListener('click', event => event.stopPropagation());
 return content;
}

/** Keep expanding place cards inside the part of the map not covered by controls. */
export function keepStopPopupVisible(map: any, popup: any, content: HTMLElement): () => void {
 const container = map.getContainer() as HTMLElement;
 const page = container.ownerDocument;
 const panel = page.querySelector<HTMLElement>('.editor-panel');
 const tools = page.querySelector<HTMLElement>('.retki-map-tools');
 const navigation = container.querySelector<HTMLElement>('.mapboxgl-ctrl-top-right');
 let frame = 0;
 const fit = () => {
  frame = 0;
  const bounds = container.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  let left = bounds.left + 12, right = bounds.right - 12;
  let top = bounds.top + 12, bottom = bounds.bottom - 28;
  if (panel) {
   const rect = panel.getBoundingClientRect();
   if (rect.width && rect.height) {
    if (rect.width < bounds.width * .6 && rect.left < bounds.left + bounds.width * .3) left = Math.max(left, rect.right + 12);
    else if (rect.top > bounds.top && rect.width >= bounds.width * .6) bottom = Math.min(bottom, rect.top - 12);
   }
  }
  if (tools) {
   const rect = tools.getBoundingClientRect();
   if (rect.width && rect.height) top = Math.max(top, rect.bottom + 12);
  }
  if (navigation) {
   const rect = navigation.getBoundingClientRect();
   if (rect.width && rect.height) right = Math.min(right, rect.left - 12);
  }
  content.style.maxWidth = `${Math.max(1, right - left - 2)}px`;
  content.style.maxHeight = `${Math.max(1, bottom - top - 18)}px`;
  // Refresh Mapbox's measured dimensions after hours expand or viewport changes.
  popup.setOffset(18);
  const rect = popup.getElement().getBoundingClientRect();
  let dx = 0, dy = 0;
  if (rect.left < left) dx = rect.left - left;
  else if (rect.right > right) dx = rect.right - right;
  if (rect.top < top) dy = rect.top - top;
  else if (rect.bottom > bottom) dy = rect.bottom - bottom;
  if (Math.abs(dx) > 1 || Math.abs(dy) > 1) map.panBy([dx, dy], {duration: 0});
 };
 const schedule = () => {cancelAnimationFrame(frame); frame = requestAnimationFrame(fit);};
 const observer = new ResizeObserver(schedule);
 for (const element of [content, container, panel, tools, navigation]) if (element) observer.observe(element);
 schedule();
 return () => {observer.disconnect(); cancelAnimationFrame(frame);};
}
