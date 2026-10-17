/** Lightweight editor icons; marker labels remain the accessible button name. */
export function MarkerKindIcon({ kind }: Readonly<{ kind: string }>) {
  const paths: Record<string, string> = {
    regroup: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8-1a2 2 0 1 0 0-4M2 20v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3m3-7a4 4 0 0 1 4 4v3',
    cafe: 'M4 4h12v8a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V4Zm12 1h2a3 3 0 0 1 0 6h-2M3 21h16',
    water: 'M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13ZM8 15a4 4 0 0 0 4 4',
    food: 'M4 3v6a3 3 0 0 0 6 0V3M7 3v18M20 21V3c-4 2-5 6-5 10h5',
    viewpoint: 'm2 20 7-14 5 9 3-5 5 10H2Zm5-10 2 2 2-2M17 3v3m-2-1h4',
    photo: 'M3 7h4l2-3h6l2 3h4v14H3V7Zm13 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0Z',
    repair: 'm14 7 3 3 4-4a7 7 0 0 1-9 9l-7 7-3-3 7-7a7 7 0 0 1 9-9l-4 4Z',
    'first-aid': 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z',
    toilets: 'M9 5a2 2 0 1 0-4 0 2 2 0 0 0 4 0Zm10 0a2 2 0 1 0-4 0 2 2 0 0 0 4 0ZM4 10h6v6H8v6H6v-6H4v-6Zm11 0h4l2 8h-3v4h-2v-4h-3l2-8Z',
    hazard: 'm12 3 10 18H2L12 3Zm0 6v5m0 3v1',
    parking: 'M5 22V2h8a6 6 0 0 1 0 12H5m4-8h4a2 2 0 0 1 0 4H9V6Z',
    lodging: 'M3 21V5m18 16V10H3m0 7h18M7 6h4v4H7V6Z',
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[kind] ?? 'M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12Z'} /></svg>;
}
