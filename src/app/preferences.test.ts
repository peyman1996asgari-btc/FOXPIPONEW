import { expect, test } from 'vitest';
import { localeDir } from '@/core/i18n/init';
import { readLocale, readTheme } from './preferences';

test('defaults are Persian and dark when nothing is stored', () => {
  expect(readLocale()).toBe('fa');
  expect(readTheme()).toBe('dark');
});

test('Persian is right-to-left and English is left-to-right', () => {
  expect(localeDir('fa')).toBe('rtl');
  expect(localeDir('en')).toBe('ltr');
});
