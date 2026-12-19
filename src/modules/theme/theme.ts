import { useSyncExternalStore } from 'react';

export type Theme = 'dark' | 'light';

export const THEME_KEY = 'theme.foxpipo';
export const DEFAULT_THEME: Theme = 'dark';
const ALL_THEMES: Theme[] = ['dark', 'light'];

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem'>;

/** Themes people may choose, from the `data-themes` attribute of <html> ("dark,light"). Dark is always allowed. Writing data-themes="dark" turns the light theme off. */
export function parseAllowedThemes(attribute: string | null | undefined): Theme[] {
  const listed = (attribute ?? '').split(',').map((x) => x.trim());
  const themes = ALL_THEMES.filter((t) => listed.includes(t));
  if (!themes.includes('dark')) themes.unshift('dark');
  return attribute ? themes : [...ALL_THEMES];
}

/** A saved or requested value becomes a theme that is allowed, otherwise dark. */
export function normalizeTheme(value: unknown, allowed: Theme[]): Theme {
  return (value === 'dark' || value === 'light') && allowed.includes(value) ? value : DEFAULT_THEME;
}

export function readStoredTheme(storage: ReadableStorage | null, allowed: Theme[]): Theme {
  try {
    return normalizeTheme(storage?.getItem(THEME_KEY), allowed);
  } catch {
    return DEFAULT_THEME;
  }
}

export function persistTheme(storage: WritableStorage | null, theme: Theme): void {
  try {
    storage?.setItem(THEME_KEY, theme);
  } catch {
    // Storage can be unavailable; the choice then lasts only for this visit.
  }
}

const browserStorage = (): Storage | null => {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
};

export const allowedThemes = (): Theme[] =>
  typeof document === 'undefined'
    ? [...ALL_THEMES]
    : parseAllowedThemes(document.documentElement.getAttribute('data-themes'));

// boot.js already put the right value on <html> before React started, so the first render agrees with what is on screen.
let current: Theme = DEFAULT_THEME;
const listeners = new Set<() => void>();

/** Called once at startup. Applies the saved theme (or dark) and returns it. */
export function initTheme(): Theme {
  const allowed = allowedThemes();
  current = readStoredTheme(browserStorage(), allowed);
  if (typeof document !== 'undefined') document.documentElement.setAttribute('data-theme', current);
  return current;
}

export function setTheme(next: Theme): void {
  const theme = normalizeTheme(next, allowedThemes());
  current = theme;
  if (typeof document !== 'undefined') document.documentElement.setAttribute('data-theme', theme);
  persistTheme(browserStorage(), theme);
  listeners.forEach((l) => l());
}

export const getTheme = (): Theme => current;

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useTheme = (): Theme => useSyncExternalStore(subscribe, getTheme, getTheme);
