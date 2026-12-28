import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { getSupabase } from '@/core/api/supabase';
import { reportError } from '@/core/errors/report';

/** Appearance chosen by the admins for everyone (table site_settings). People cannot change it. */
export interface SiteSettings {
  motionEnabled: boolean;
  /** 0.25 to 3; 1 is the designed speed. */
  motionSpeed: number;
  clockStyle: 'classic' | 'modern';
}

export const DEFAULT_SITE: SiteSettings = { motionEnabled: true, motionSpeed: 1, clockStyle: 'classic' };
/** Read by public/boot.js too, so the first paint already follows the last known choice. */
export const SITE_KEY = 'site.foxpipo';

const cacheSchema = z.object({
  motionEnabled: z.boolean(),
  motionSpeed: z.number().min(0.25).max(3),
  clockStyle: z.enum(['classic', 'modern']),
});
const rowSchema = z.object({
  motion_enabled: z.boolean(),
  motion_speed: z.coerce.number().min(0.25).max(3),
  clock_style: z.enum(['classic', 'modern']),
});

function readCache(): SiteSettings {
  try {
    const parsed = cacheSchema.safeParse(JSON.parse(localStorage.getItem(SITE_KEY) ?? 'null'));
    return parsed.success ? parsed.data : DEFAULT_SITE;
  } catch {
    return DEFAULT_SITE;
  }
}

let current: SiteSettings | null = null;
const listeners = new Set<() => void>();

export const getSiteSettings = (): SiteSettings => (current ??= readCache());

/** Puts the motion choice on <html>. The operating system's "reduce motion" always wins. */
export function applySiteSettings(settings: SiteSettings = getSiteSettings()): void {
  const root = document.documentElement;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const on = settings.motionEnabled && !reduce;
  root.setAttribute('data-motion', on ? 'on' : 'off');
  root.style.setProperty('--motion-speed', String(settings.motionSpeed));
  // Anything still waiting to be revealed must show at once.
  if (!on)
    for (const el of document.querySelectorAll('[data-reveal="pending"]')) el.setAttribute('data-reveal', '');
}

export function setSiteSettings(next: SiteSettings): void {
  current = next;
  try {
    localStorage.setItem(SITE_KEY, JSON.stringify(next));
  } catch {
    /* Storage can be unavailable; the choice then lasts for this visit. */
  }
  applySiteSettings(next);
  listeners.forEach((l) => l());
}

/** Loads the current choice. On any failure the last known one stays. */
export async function refreshSiteSettings(): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('motion_enabled,motion_speed,clock_style')
      .maybeSingle();
    if (error) throw error;
    const row = rowSchema.safeParse(data);
    if (row.success)
      setSiteSettings({
        motionEnabled: row.data.motion_enabled,
        motionSpeed: row.data.motion_speed,
        clockStyle: row.data.clock_style,
      });
  } catch (error) {
    reportError(error, { code: 'SITE_SETTINGS_LOAD' });
  }
}

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useSiteSettings = (): SiteSettings =>
  useSyncExternalStore(subscribe, getSiteSettings, getSiteSettings);

export const resetSiteSettingsForTests = (): void => {
  current = null;
};
