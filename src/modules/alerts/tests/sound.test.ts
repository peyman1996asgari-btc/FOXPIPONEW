import { beforeEach, expect, test, vi } from 'vitest';
import { armSound, playChime, resetSoundForTests, shouldPlay, soundIsUnlocked } from '../lib/sound';

beforeEach(() => {
  resetSoundForTests();
  vi.unstubAllGlobals();
});

test('which severities make a sound under each setting', () => {
  expect(shouldPlay('off', 'critical')).toBe(false);
  expect(shouldPlay('critical', 'critical')).toBe(true);
  expect(shouldPlay('critical', 'warning')).toBe(false);
  expect(shouldPlay('all', 'info')).toBe(true);
});

test('no autoplay: nothing plays before the first interaction, and the preview (a click) may force it', () => {
  const start = vi.fn();
  class FakeCtx {
    state = 'running';
    currentTime = 0;
    destination = {};
    createOscillator = () => ({
      type: '',
      frequency: { value: 0 },
      connect: (n: unknown) => n,
      start,
      stop: vi.fn(),
    });
    createGain = () => ({
      gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: (n: unknown) => n,
    });
  }
  vi.stubGlobal('AudioContext', FakeCtx);
  expect(playChime('info')).toBe(false);
  expect(start).not.toHaveBeenCalled();
  expect(playChime('info', { force: true })).toBe(true);
  expect(start).toHaveBeenCalledTimes(2);
});

test('the first pointer or key event unlocks the sound', () => {
  const target = new EventTarget();
  armSound(target as unknown as Window);
  expect(soundIsUnlocked()).toBe(false);
  target.dispatchEvent(new Event('pointerdown'));
  expect(soundIsUnlocked()).toBe(true);
});

test('a browser without WebAudio returns false instead of throwing', () => {
  vi.stubGlobal('AudioContext', undefined);
  expect(playChime('info', { force: true })).toBe(false);
});
