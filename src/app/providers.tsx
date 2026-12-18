import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { i18n as I18n } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { DEFAULT_LOCALE, isLocale } from '@/core/i18n/init';
import type { Locale } from '@/core/i18n/init';
import { LOCALE_KEY, THEME_KEY, applyLocale, applyTheme, persist, readTheme } from './preferences';
import type { Theme } from './preferences';

interface PreferencesValue {
  theme: Theme;
  locale: Locale;
  setTheme: (theme: Theme) => void;
  setLocale: (locale: Locale) => void;
}

const PreferencesContext = createContext<PreferencesValue | null>(null);

/** Theme and language preferences. M3 replaces this with the theme and locale system modules. */
export function AppProviders({ i18n, children }: { i18n: I18n; children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(readTheme);
  const [locale, setLocaleState] = useState<Locale>(() =>
    isLocale(i18n.language) ? i18n.language : DEFAULT_LOCALE,
  );

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    applyTheme(next);
    persist(THEME_KEY, next);
  }, []);

  const setLocale = useCallback(
    (next: Locale) => {
      void i18n.changeLanguage(next);
      setLocaleState(next);
      applyLocale(next);
      persist(LOCALE_KEY, next);
    },
    [i18n],
  );

  const value = useMemo(() => ({ theme, locale, setTheme, setLocale }), [theme, locale, setTheme, setLocale]);

  return (
    <I18nextProvider i18n={i18n}>
      <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
    </I18nextProvider>
  );
}

export function usePreferences(): PreferencesValue {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error('usePreferences must be used inside AppProviders');
  return value;
}
