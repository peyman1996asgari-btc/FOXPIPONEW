import { createInstance } from 'i18next';
import { afterEach, describe, expect, test } from 'vitest';
import {
  LOCALE_KEY,
  bindLocale,
  moduleResources,
  namespacesFromFiles,
  persistLocale,
  readStoredLocale,
} from '../locale';

describe('saved language', () => {
  test('nothing saved gives Persian', () => {
    expect(readStoredLocale({ getItem: () => null })).toBe('fa');
    expect(readStoredLocale(null)).toBe('fa');
  });

  test('en is read back; junk gives Persian', () => {
    expect(readStoredLocale({ getItem: () => 'en' })).toBe('en');
    expect(readStoredLocale({ getItem: () => 'de' })).toBe('fa');
  });

  test('a broken storage never throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(readStoredLocale(broken)).toBe('fa');
    expect(() => persistLocale('en', broken)).not.toThrow();
  });

  test('persist writes under the shared key', () => {
    const seen: [string, string][] = [];
    persistLocale('en', { setItem: (k, v) => void seen.push([k, v]) });
    expect(seen).toEqual([[LOCALE_KEY, 'en']]);
  });
});

describe('translation namespaces', () => {
  test('files become namespaces named after the module id, per language', () => {
    const out = namespacesFromFiles({
      '/src/modules/journal/locales/fa.json': { default: { name: 'ژورنال' } },
      '/src/modules/journal/locales/en.json': { default: { name: 'Journal' } },
      '/src/modules/theme/locales/en.json': { default: { name: 'Theme' } },
      '/src/modules/theme/locales/de.json': { default: { name: 'Thema' } },
    });
    expect(out.fa).toEqual({ journal: { name: 'ژورنال' } });
    expect(out.en).toEqual({ journal: { name: 'Journal' }, theme: { name: 'Theme' } });
  });

  test('the real module folders give both languages the same namespaces', () => {
    const real = moduleResources();
    expect(Object.keys(real.fa).sort()).toEqual(Object.keys(real.en).sort());
    expect(Object.keys(real.fa)).toEqual(expect.arrayContaining(['journal', 'theme', 'locale']));
  });
});

describe('language change', () => {
  const instances: (() => void)[] = [];
  afterEach(() => instances.splice(0).forEach((stop) => stop()));

  test('any language change goes through bindLocale without throwing outside a browser', async () => {
    const i18n = createInstance();
    await i18n.init({ lng: 'fa', resources: { fa: { translation: {} }, en: { translation: {} } } });
    instances.push(bindLocale(i18n));
    await expect(i18n.changeLanguage('en')).resolves.toBeDefined();
    expect(i18n.language).toBe('en');
  });
});
