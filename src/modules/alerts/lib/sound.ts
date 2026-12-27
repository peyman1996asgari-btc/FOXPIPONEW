import type { Severity, SoundMode } from '../data/alerts.schemas';

// Sound is generated with WebAudio (no audio file) and plays only after the person has touched the page at least once,
// which is also what browsers require. The default setting is "off".
let activated = false;
let armed = false;
let context: AudioContext | null = null;

/** Starts listening for the first real interaction. Safe to call many times. */
export function armSound(target: Pick<Window, 'addEventListener' | 'removeEventListener'> = window): void {
  if (armed || activated) return;
  armed = true;
  const done = () => {
    activated = true;
    for (const type of ['pointerdown', 'keydown'] as const) target.removeEventListener(type, done);
  };
  for (const type of ['pointerdown', 'keydown'] as const) target.addEventListener(type, done, { once: true });
}

export const soundIsUnlocked = (): boolean => activated;
export const resetSoundForTests = (): void => {
  activated = false;
  armed = false;
  context = null;
};

/** Whether a new alert of this severity should make a sound under this setting. */
export const shouldPlay = (mode: SoundMode, severity: Severity): boolean =>
  mode === 'all' || (mode === 'critical' && severity === 'critical');

type AudioCtor = typeof AudioContext;

function audio(): AudioContext | null {
  if (context) return context;
  const Ctor: AudioCtor | undefined =
    globalThis.AudioContext ??
    (globalThis as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    context = new Ctor();
  } catch {
    context = null;
  }
  return context;
}

/** One soft two-note chime. Critical alerts use a lower, longer one. Returns false when nothing could be played. */
export function playChime(severity: Severity, { force = false }: { force?: boolean } = {}): boolean {
  if (!activated && !force) return false;
  const ctx = audio();
  if (!ctx) return false;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const notes = severity === 'critical' ? [440, 330] : [660, 880];
    const length = severity === 'critical' ? 0.28 : 0.18;
    notes.forEach((freq, i) => {
      const start = ctx.currentTime + i * length;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + length + 0.02);
    });
    return true;
  } catch {
    return false;
  }
}
