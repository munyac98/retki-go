import {STOP_LABEL, type StopKind} from './stop-icons';

export type StopPlace = Readonly<{
 kind: StopKind; name?: string; address?: string; openingHours?: readonly string[];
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
