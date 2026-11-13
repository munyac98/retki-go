/** One-tap colour sets for multi-colour routes. Stripes repeat to keep a flag's proportions. */
export type ColorPreset = Readonly<{ id: string; label: string; colors: readonly string[]; mode: 'blend' | 'bands' | 'ribbon' }>;

export const COLOR_PRESETS: readonly ColorPreset[] = [
  { id: 'pride', label: 'Pride', colors: ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982'], mode: 'ribbon' },
  { id: 'trans', label: 'Trans', colors: ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa'], mode: 'ribbon' },
  { id: 'bi', label: 'Bi', colors: ['#d60270', '#d60270', '#9b4f96', '#0038a8', '#0038a8'], mode: 'ribbon' },
  { id: 'pan', label: 'Pan', colors: ['#ff218c', '#ffd800', '#21b1ff'], mode: 'ribbon' },
  { id: 'nonbinary', label: 'Non-binary', colors: ['#fcf434', '#ffffff', '#9c59d1', '#2c2c2c'], mode: 'ribbon' },
  { id: 'lesbian', label: 'Lesbian', colors: ['#d52d00', '#ff9a56', '#ffffff', '#d362a4', '#a30262'], mode: 'ribbon' },
  { id: 'asexual', label: 'Asexual', colors: ['#000000', '#a3a3a3', '#ffffff', '#800080'], mode: 'ribbon' },
  { id: 'sunset', label: 'Sunset', colors: ['#2a1b5c', '#c2185b', '#ff7043', '#ffca28'], mode: 'blend' },
  { id: 'ocean', label: 'Ocean', colors: ['#0b3c5d', '#1d7fb8', '#5fc9d8', '#c9f2ef'], mode: 'blend' },
];

/** CSS for a preset chip: stripes across, like the flag itself. */
export function presetSwatch(preset: ColorPreset): string {
  const { colors } = preset;
  if (preset.mode === 'blend') return `linear-gradient(90deg, ${colors.join(', ')})`;
  return `linear-gradient(180deg, ${colors.map((color, index) => `${color} ${index / colors.length * 100}% ${(index + 1) / colors.length * 100}%`).join(', ')})`;
}
