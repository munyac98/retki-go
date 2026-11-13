import assert from 'node:assert/strict';
import {stopPopupContent, type StopPlace} from '../web/mapper/stop-popup';

class Element {
 children: Element[] = []; textContent = ''; className = ''; disabled = false;
 listeners: Record<string, (event: any) => void> = {};
 constructor(readonly tagName: string) {}
 append(...items: Element[]) { this.children.push(...items); }
 addEventListener(type: string, callback: (event: any) => void) { this.listeners[type] = callback; }
}
const originalDocument = globalThis.document;
(globalThis as any).document = {createElement: (tag: string) => new Element(tag)};
try {
 const place: StopPlace = {kind: 'cafe', name: '<img src=x onerror=alert(1)>', address: '12 Main St',
  latitude: 43, longitude: -79, distanceAlongMeters: 29300, offRouteMeters: 9,
  openingHours: ['Sun 08:00–16:00', 'Mon 09:00–17:00']};
 let additions = 0;
 const popup = stopPopupContent(place, false, () => additions++) as unknown as Element;
 const nodes = (node: Element): Element[] => [node, ...node.children.flatMap(nodes)];
 const all = nodes(popup);
 assert.equal(all.find(node => node.tagName === 'h3')?.textContent, place.name, 'Provider names are text, not HTML');
 assert.deepEqual(all.filter(node => node.tagName === 'dd').map(node => node.textContent), ['29.3 km', '9 m']);
 assert.deepEqual(all.filter(node => node.tagName === 'li').map(node => node.textContent), place.openingHours);
 assert.equal(all.find(node => node.tagName === 'p')?.textContent, '12 Main St');
 const add = all.find(node => node.tagName === 'button')!;
 assert.equal(add.disabled, false);
 let stopped = false;
 add.listeners.click({stopPropagation() {stopped = true;}});
 assert.equal(additions, 1); assert.equal(stopped, true);
 const unavailable = nodes(stopPopupContent({...place, openingHours: undefined}, true, () => {}) as unknown as Element);
 assert.ok(unavailable.some(node => node.textContent === 'Hours unavailable'));
 assert.ok(!unavailable.some(node => node.tagName === 'details'));
 assert.equal(unavailable.find(node => node.tagName === 'button')?.disabled, true);
 console.log('PASS: stop popup metadata, missing hours, safe text, metrics and add action.');
} finally { globalThis.document = originalDocument; }
