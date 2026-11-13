/** Icons for stops along a route, shared by the list, summary chips and map markers. */
export type StopKind = 'water' | 'cafe' | 'food';

export const STOP_LABEL: Record<StopKind, string> = {water: 'Drinking water', cafe: 'Café', food: 'Food'};

const PATHS: Record<StopKind, string> = {
  // Droplet
  water: '<path d="M12 3.5s5.5 6 5.5 10.2a5.5 5.5 0 0 1-11 0C6.5 9.5 12 3.5 12 3.5Z"/>',
  // Cup with steam
  cafe: '<path d="M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-4Z"/><path d="M16 11.5h1.2a2.3 2.3 0 0 1 0 4.6H16"/><path d="M9 4.5v2.5M12 4.5v2.5"/>',
  // Fork and knife
  food: '<path d="M8 3v7a2 2 0 0 1-2 2M8 3v7a2 2 0 0 0 2 2M8 12v9M6 3v4M10 3v4"/><path d="M17 21V3c-2 1.2-3 4-3 7.5h3"/>',
};

/** SVG markup for a stop icon, for DOM elements such as map markers. */
export function stopIconMarkup(kind: StopKind): string {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${PATHS[kind]}</svg>`;
}

export function StopIcon({kind}: Readonly<{kind: StopKind}>) {
  return <span className={`retki-stop-icon retki-stop-icon--${kind}`} aria-hidden="true" dangerouslySetInnerHTML={{__html: stopIconMarkup(kind)}} />;
}
