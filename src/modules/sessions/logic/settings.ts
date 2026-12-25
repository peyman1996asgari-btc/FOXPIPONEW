/** Display preferences, kept in this browser only. */
import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { SESSION_IDS } from './sessions';

export const TIMEZONES = [
  'Asia/Tehran',
  'UTC',
  'Asia/Dubai',
  'Europe/Istanbul',
  'Europe/London',
  'Europe/Berlin',
  'America/New_York',
  'Asia/Tokyo',
  'Australia/Sydney',
] as const;

const schema = z.object({
  tz: z.enum(TIMEZONES),
  focus: z.enum(['all', 'gold', 'crypto']),
  alerts: z.boolean(),
  rules: z.object({
    enabled: z.boolean(),
    allowed: z.array(z.enum(SESSION_IDS)),
    firstMinutes: z.number().int().min(0).max(240),
    lastMinutes: z.number().int().min(0).max(240),
  }),
});
export type SessionSettings = z.infer<typeof schema>;

export const DEFAULT_SETTINGS: SessionSettings = {
  tz: 'Asia/Tehran',
  focus: 'gold',
  alerts: false,
  rules: { enabled: false, allowed: ['london', 'newyork'], firstMinutes: 15, lastMinutes: 30 },
};

const KEY = 'sessions.foxpipo';
const listeners = new Set<() => void>();
let cached: SessionSettings | null = null;

export function readSettings(): SessionSettings {
  if (cached) return cached;
  try {
    const parsed = schema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
    cached = parsed.success ? parsed.data : DEFAULT_SETTINGS;
  } catch {
    cached = DEFAULT_SETTINGS;
  }
  return cached;
}

export function saveSettings(patch: Partial<SessionSettings>): void {
  cached = { ...readSettings(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(cached));
  } catch {
    /* Private mode: the choice lasts until the page is closed. */
  }
  listeners.forEach((l) => l());
}

export function useSettings(): SessionSettings {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, readSettings);
}
