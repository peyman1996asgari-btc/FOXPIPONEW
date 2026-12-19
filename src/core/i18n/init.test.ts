import { expect, test } from 'vitest';
import { DEFAULT_LOCALE, createI18n, isLocale, localeDir } from './init';

test('Persian is the default, right-to-left; English is left-to-right', () => {
  expect(DEFAULT_LOCALE).toBe('fa');
  expect(localeDir('fa')).toBe('rtl');
  expect(localeDir('en')).toBe('ltr');
  expect(isLocale('de')).toBe(false);
});

test('a missing key in English falls back to Persian', () => {
  const i18n = createI18n('en', { fa: { x: { only: 'فقط فارسی' } }, en: { x: {} } });
  expect(i18n.t('only', { ns: 'x' })).toBe('فقط فارسی');
});
