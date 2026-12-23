/** Abstract avatar presets, drawn from the brand colours. They are original shapes (no character, no logo, no mascot). */
export type PresetShape = 'rings' | 'diamond' | 'stripes' | 'dots' | 'wave' | 'peak';
export type PresetTone = 'blue' | 'teal' | 'coral' | 'gold';

export interface Preset {
  id: string;
  shape: PresetShape;
  tone: PresetTone;
}

export const TONE_VAR: Record<PresetTone, string> = {
  blue: 'var(--color-action-primary)',
  teal: 'var(--color-accent-teal)',
  coral: 'var(--color-brand-coral)',
  gold: 'var(--color-brand-gold)',
};

const make = (shape: PresetShape, a: PresetTone, b: PresetTone): Preset[] => [
  { id: `${shape}-${a}`, shape, tone: a },
  { id: `${shape}-${b}`, shape, tone: b },
];

export const PRESETS: Preset[] = [
  ...make('rings', 'blue', 'teal'),
  ...make('diamond', 'coral', 'gold'),
  ...make('stripes', 'blue', 'teal'),
  ...make('dots', 'coral', 'gold'),
  ...make('wave', 'blue', 'teal'),
  ...make('peak', 'coral', 'gold'),
];

export const PRESET_IDS: string[] = PRESETS.map((p) => p.id);
export const presetById = (id: string | null | undefined): Preset | null =>
  PRESETS.find((p) => p.id === id) ?? null;

/** A random preset; `exclude` avoids returning the one already in use. `rand` is injectable for tests. */
export function randomPreset(exclude?: string | null, rand: () => number = Math.random): Preset {
  const pool = PRESETS.filter((p) => p.id !== exclude);
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))]!;
}
