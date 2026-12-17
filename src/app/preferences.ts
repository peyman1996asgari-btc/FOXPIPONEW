import { DEFAULT_LOCALE, isLocale, localeDir } from '@/core/i18n/init';
import type { Locale } from '@/core/i18n/init';

export type Theme = 'dark' | 'light';

export const THEME_KEY = 'theme.foxpipo';
export const LOCALE_KEY = 'locale.foxpipo';

function read(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function persist(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable; the choice then lasts only for this visit.
  }
}

export function readTheme(): Theme {
  return read(THEME_KEY) === 'light' ? 'light' : 'dark';
}

export function readLocale(): Locale {
  const value = read(LOCALE_KEY);
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme);
}

export function applyLocale(locale: Locale): void {
  document.documentElement.lang = locale;
  document.documentElement.dir = localeDir(locale);
}
