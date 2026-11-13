/** One-tap colour sets for multi-colour routes. Custom colours cover anything else. */
export type ColorPreset = Readonly<{ id: string; label: string; colors: readonly string[]; mode: 'blend' | 'bands' | 'ribbon' }>;

export const COLOR_PRESETS: readonly ColorPreset[] = [
  { id: 'terrain', label: 'Terrain', colors: ['#2d6a4f', '#74c69d', '#e9c46a', '#bc6c25', '#f4f1ea'], mode: 'blend' },
  { id: 'rainbow', label: 'Rainbow', colors: ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'], mode: 'blend' },
  { id: 'sunset', label: 'Sunset', colors: ['#2a1b5c', '#c2185b', '#ff7043', '#ffca28'], mode: 'blend' },
  { id: 'ocean', label: 'Ocean', colors: ['#0b3c5d', '#1d7fb8', '#5fc9d8', '#c9f2ef'], mode: 'blend' },
  { id: 'forest', label: 'Forest', colors: ['#1b4332', '#40916c', '#95d5b2'], mode: 'blend' },
  { id: 'fire', label: 'Fire', colors: ['#6a040f', '#d00000', '#f48c06', '#ffba08'], mode: 'blend' },
  { id: 'aurora', label: 'Aurora', colors: ['#0d1b2a', '#2ec4b6', '#7b2cbf', '#c77dff'], mode: 'blend' },
  { id: 'neon', label: 'Neon', colors: ['#ff00a8', '#00e5ff', '#b2ff00'], mode: 'bands' },
  { id: 'racing', label: 'Racing', colors: ['#ffffff', '#d62828', '#ffffff'], mode: 'ribbon' },
];

/** CSS for a preset chip, drawn the way the preset draws the route. */
export function presetSwatch(preset: ColorPreset): string {
  const { colors } = preset;
  if (preset.mode === 'blend') return `linear-gradient(90deg, ${colors.join(', ')})`;
  return `linear-gradient(180deg, ${colors.map((color, index) => `${color} ${index / colors.length * 100}% ${(index + 1) / colors.length * 100}%`).join(', ')})`;
}
