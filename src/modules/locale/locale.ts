import type { i18n as I18n } from 'i18next';
import { DEFAULT_LOCALE, isLocale, localeDir } from '@/core/i18n/init';
import type { ExtraResources, Locale } from '@/core/i18n/init';

export const LOCALE_KEY = 'locale.foxpipo';

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem'>;

const browserStorage = (): Storage | null => {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
};

/** Saved language, or Persian. */
export function readStoredLocale(storage: ReadableStorage | null = browserStorage()): Locale {
  try {
    const value = storage?.getItem(LOCALE_KEY);
    return isLocale(value) ? value : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export function persistLocale(locale: Locale, storage: WritableStorage | null = browserStorage()): void {
  try {
    storage?.setItem(LOCALE_KEY, locale);
  } catch {
    // Storage can be unavailable; the choice then lasts only for this visit.
  }
}

/** Puts language and direction on <html>. */
export function applyLocale(locale: Locale): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
  document.documentElement.dir = localeDir(locale);
}

/** Makes every language change, from any caller, update <html> lang and dir and the saved choice. Returns the stop function. */
export function bindLocale(instance: I18n): () => void {
  const onChange = (lng: string) => {
    if (!isLocale(lng)) return;
    applyLocale(lng);
    persistLocale(lng);
  };
  applyLocale(isLocale(instance.language) ? instance.language : DEFAULT_LOCALE);
  instance.on('languageChanged', onChange);
  return () => instance.off('languageChanged', onChange);
}

type Json = { default: object };

/** Groups translation files as `{ "/src/modules/<id>/locales/<locale>.json": json }` into namespaces named after the module id. */
export function namespacesFromFiles(files: Record<string, Json>): ExtraResources {
  const out: ExtraResources = { fa: {}, en: {} };
  for (const [path, mod] of Object.entries(files)) {
    const [, , , id, , file] = path.split('/');
    const locale = file?.replace(/\.json$/, '');
    if (id && isLocale(locale)) out[locale][id] = mod.default;
  }
  return out;
}

const moduleFiles = import.meta.glob<Json>('/src/modules/*/locales/*.json', { eager: true });

/** Translation files of all modules (and this one), each as a namespace named after its module id. */
export const moduleResources = (): ExtraResources => namespacesFromFiles(moduleFiles);
