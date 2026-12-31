/** Which market the person follows. One choice for the whole site, kept on this device. */
import { useSyncExternalStore } from 'react';

export const FOCUS_OPTIONS = ['all', 'forex', 'crypto'] as const;
export type MarketFocus = (typeof FOCUS_OPTIONS)[number];

const KEY = 'focus.foxpipo';
const listeners = new Set<() => void>();
let cached: MarketFocus | null = null;

export function readFocus(): MarketFocus {
  if (cached) return cached;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(KEY);
  } catch {
    /* Private mode. */
  }
  cached = FOCUS_OPTIONS.find((f) => f === stored) ?? 'all';
  return cached;
}

export function saveFocus(next: MarketFocus): void {
  cached = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* The choice lasts until the page is closed. */
  }
  listeners.forEach((l) => l());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useFocus = (): MarketFocus => useSyncExternalStore(subscribe, readFocus, readFocus);

/** Gold and EUR/USD belong to the forex side; BTC and ETH to crypto. */
export const marketOf = (symbol: string): 'forex' | 'crypto' =>
  symbol.startsWith('BTC') || symbol.startsWith('ETH') ? 'crypto' : 'forex';

export const inFocus = (symbol: string, focus: MarketFocus): boolean =>
  focus === 'all' || marketOf(symbol) === focus;

export const resetFocusForTests = (): void => {
  cached = null;
};
