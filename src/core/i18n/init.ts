import { createInstance } from 'i18next';
import type { i18n as I18n, Resource } from 'i18next';
import { initReactI18next } from 'react-i18next';
import commonEn from './locales/en.json';
import commonFa from './locales/fa.json';

export const LOCALES = ['fa', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'fa';

export const isLocale = (value: unknown): value is Locale => value === 'fa' || value === 'en';
export const localeDir = (locale: Locale): 'rtl' | 'ltr' => (locale === 'fa' ? 'rtl' : 'ltr');

/** Translation namespaces supplied by the caller (shells now, modules from M3), per locale. */
export type ExtraResources = Record<Locale, Record<string, object>>;

/** Builds an i18next instance with the shared "common" namespace plus the given namespaces. Resources are inline, so it is ready at once. */
export function createI18n(locale: Locale, extra: ExtraResources = { fa: {}, en: {} }): I18n {
  const resources: Resource = {
    fa: { common: commonFa, ...extra.fa },
    en: { common: commonEn, ...extra.en },
  };
  const instance = createInstance();
  void instance.use(initReactI18next).init({
    lng: locale,
    fallbackLng: DEFAULT_LOCALE,
    defaultNS: 'common',
    ns: Object.keys(resources.fa ?? {}),
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  return instance;
}
