// The site's clock. The device clock can be wrong by hours, so "now" is the device clock plus the difference to the
// time of the web server that serves the site (its Date header). Until the first answer arrives the difference is 0.
import { useSyncExternalStore } from 'react';

let offset = 0;
let synced = false;
const listeners = new Set<() => void>();

/** The current moment in milliseconds, corrected by the internet time. */
export const nowMs = (): number => Date.now() + offset;
export const now = (): Date => new Date(nowMs());

/** How far the device clock is ahead of the internet time, in milliseconds (negative = behind). */
export const deviceSkewMs = (): number => (offset === 0 ? 0 : -offset);
export const isClockSynced = (): boolean => synced;

export const useDeviceSkew = (): number =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    deviceSkewMs,
    deviceSkewMs,
  );

/** Asks the web server for the time. Returns false (and keeps the last value) when it cannot be read. */
export async function syncClock(url: string = `${import.meta.env.BASE_URL}index.html`): Promise<boolean> {
  try {
    const sent = Date.now();
    const res = await fetch(`${url}?t=${sent}`, { method: 'HEAD', cache: 'no-store' });
    const received = Date.now();
    const server = Date.parse(res.headers.get('date') ?? '');
    if (!Number.isFinite(server)) return false;
    // A cache in front of the server says how old its copy is; the header has whole seconds, so add half of one.
    const age = Number(res.headers.get('age') ?? 0) || 0;
    const measured = server + age * 1000 + 500 - (sent + received) / 2;
    // Differences under two seconds are the resolution of the header, not a wrong clock.
    offset = Math.abs(measured) < 2000 ? 0 : Math.round(measured);
    synced = true;
    listeners.forEach((l) => l());
    return true;
  } catch {
    return false;
  }
}

/** Sync at start, when the tab comes back and every ten minutes. */
export function startClockSync(): void {
  void syncClock();
  window.addEventListener('focus', () => void syncClock());
  window.addEventListener('online', () => void syncClock());
  window.setInterval(() => void syncClock(), 10 * 60_000);
}

export const resetClockForTests = (): void => {
  offset = 0;
  synced = false;
};
