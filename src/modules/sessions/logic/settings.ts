/** Display preferences, kept in this browser only. */
import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { CLOCK_STYLES, TIMELINE_STYLES } from '@/core/site/config';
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

const minutes = (fallback: number) => z.number().int().min(0).max(240).catch(fallback);

// Each field falls back on its own, so a new or broken one never resets the rest.
const schema = z.object({
  tz: z.enum(TIMEZONES).catch('Asia/Tehran'),
  alerts: z.boolean().catch(false),
  rules: z
    .object({
      enabled: z.boolean().catch(false),
      allowed: z.array(z.enum(SESSION_IDS)).catch(['london', 'newyork']),
      firstMinutes: minutes(15),
      lastMinutes: minutes(30),
      /** Stay out this long before and after a very important release; 0 is off. */
      newsMinutes: minutes(0),
    })
    .catch({
      enabled: false,
      allowed: ['london', 'newyork'],
      firstMinutes: 15,
      lastMinutes: 30,
      newsMinutes: 0,
    }),
  /** The person's own designs; null follows the admins' default. */
  clock: z.enum(CLOCK_STYLES).nullable().catch(null),
  timeline: z.enum(TIMELINE_STYLES).nullable().catch(null),
  /** Importance levels of releases that raise an alert (3 is very important). */
  news: z.array(z.number().int().min(1).max(3)).catch([3]),
  /** Releases watched one by one, whatever their level. */
  watched: z.array(z.string().max(160)).max(50).catch([]),
});
export type SessionSettings = z.infer<typeof schema>;

export const DEFAULT_SETTINGS: SessionSettings = schema.parse({});

const KEY = 'sessions.foxpipo';
const listeners = new Set<() => void>();
let cached: SessionSettings | null = null;

export function readSettings(): SessionSettings {
  if (cached) return cached;
  try {
    const parsed = schema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? '{}'));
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
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    readSettings,
    readSettings,
  );
}
