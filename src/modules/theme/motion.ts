import { useSyncExternalStore } from 'react';

export type Motion = 'on' | 'off';

/** Same key and same rules as public/boot.js. */
export const MOTION_KEY = 'motion.foxpipo';

const listeners = new Set<() => void>();

export const getMotion = (): Motion =>
  typeof document !== 'undefined' && document.documentElement.getAttribute('data-motion') === 'off'
    ? 'off'
    : 'on';

export function setMotion(next: Motion): void {
  document.documentElement.setAttribute('data-motion', next);
  if (next === 'off') {
    // Anything still waiting to be revealed must show at once.
    for (const el of document.querySelectorAll('[data-reveal="pending"]')) el.setAttribute('data-reveal', '');
  }
  try {
    window.localStorage.setItem(MOTION_KEY, next);
  } catch {
    // Storage can be unavailable; the choice then lasts only for this visit.
  }
  listeners.forEach((l) => l());
}

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useMotion = (): Motion => useSyncExternalStore(subscribe, getMotion, getMotion);
