/** The alert sounds. Each is synthesized from a few notes, so nothing is downloaded. */

export const SOUND_IDS = [
  'chime',
  'deep',
  'drop',
  'bell',
  'marimba',
  'harp',
  'ping',
  'bubble',
  'wood',
  'digital',
  'gong',
  'bird',
  'success',
  'radar',
  'alarm',
] as const;
export type SoundId = (typeof SOUND_IDS)[number];

export interface Note {
  /** Seconds after the sound starts. */
  at: number;
  /** Seconds until it has faded out. */
  length: number;
  freq: number;
  /** Slides to this frequency over the note. */
  to?: number;
  wave?: OscillatorType;
  gain?: number;
}

const run = (freqs: number[], step: number, more: Omit<Note, 'at' | 'freq'>): Note[] =>
  freqs.map((freq, i) => ({ ...more, at: i * step, freq }));

/** A struck object: a fundamental with quieter partials that die sooner. */
const struck = (freq: number, length: number, ratios: number[], gain = 0.08): Note[] =>
  ratios.map((ratio, i) => ({ at: 0, freq: freq * ratio, length: length / (i + 1), gain: gain / (i + 1) }));

export const SOUNDS: Record<SoundId, Note[]> = {
  chime: run([660, 880], 0.18, { length: 0.18 }),
  deep: run([440, 330], 0.28, { length: 0.28 }),
  // Water: a quick upward glide, then a smaller drop after it.
  drop: [
    { at: 0, freq: 480, to: 1500, length: 0.11, gain: 0.11 },
    { at: 0.17, freq: 720, to: 1900, length: 0.09, gain: 0.06 },
  ],
  bell: struck(784, 1.1, [1, 2.76, 5.4]),
  marimba: run([523, 659, 784], 0.11, { length: 0.22, wave: 'triangle', gain: 0.11 }),
  harp: run([392, 523, 659, 784, 1047], 0.07, { length: 0.5, wave: 'triangle', gain: 0.07 }),
  ping: [{ at: 0, freq: 1568, length: 0.45 }],
  bubble: [0, 0.09, 0.18].map((at, i) => ({ at, freq: 300 + i * 90, to: 800 + i * 150, length: 0.08 })),
  wood: [
    { at: 0, freq: 900, to: 620, length: 0.06, wave: 'triangle', gain: 0.14 },
    { at: 0.14, freq: 900, to: 620, length: 0.06, wave: 'triangle', gain: 0.14 },
  ],
  digital: run([988, 1319, 988, 1319], 0.09, { length: 0.07, wave: 'square', gain: 0.035 }),
  gong: struck(146, 1.6, [1, 1.48, 2.09, 2.95], 0.12),
  bird: [
    { at: 0, freq: 2100, to: 3200, length: 0.09, gain: 0.05 },
    { at: 0.12, freq: 2600, to: 1900, length: 0.08, gain: 0.05 },
    { at: 0.25, freq: 2300, to: 3400, length: 0.1, gain: 0.05 },
  ],
  success: [...run([523, 659, 784], 0.1, { length: 0.16 }), { at: 0.3, freq: 1047, length: 0.4 }],
  radar: [0, 0.35].map((at) => ({ at, freq: 1200, to: 1180, length: 0.28 })),
  alarm: run([880, 622, 880, 622, 880, 622], 0.13, { length: 0.11, wave: 'sawtooth', gain: 0.045 }),
};
