import { describe, expect, test } from 'vitest';
import {
  DEFAULT_THEME,
  THEME_KEY,
  normalizeTheme,
  parseAllowedThemes,
  persistTheme,
  readStoredTheme,
} from '../theme';

const storageOf = (value: string | null) => ({ getItem: (k: string) => (k === THEME_KEY ? value : null) });

describe('allowed themes', () => {
  test('without the attribute both themes are allowed', () => {
    expect(parseAllowedThemes(null)).toEqual(['dark', 'light']);
    expect(parseAllowedThemes('dark,light')).toEqual(['dark', 'light']);
  });

  test('data-themes="dark" turns the light theme off', () => {
    expect(parseAllowedThemes('dark')).toEqual(['dark']);
  });

  test('dark is always allowed, even if the attribute forgets it', () => {
    expect(parseAllowedThemes('light')).toEqual(['dark', 'light']);
    expect(parseAllowedThemes('nonsense')).toEqual(['dark']);
  });
});

describe('saved theme', () => {
  test('nothing saved gives dark', () => {
    expect(readStoredTheme(storageOf(null), ['dark', 'light'])).toBe('dark');
    expect(readStoredTheme(null, ['dark', 'light'])).toBe('dark');
  });

  test('light is used only when allowed', () => {
    expect(readStoredTheme(storageOf('light'), ['dark', 'light'])).toBe('light');
    expect(readStoredTheme(storageOf('light'), ['dark'])).toBe('dark');
  });

  test('junk values give dark', () => {
    expect(normalizeTheme('blue', ['dark', 'light'])).toBe(DEFAULT_THEME);
    expect(normalizeTheme(undefined, ['dark', 'light'])).toBe(DEFAULT_THEME);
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
    expect(readStoredTheme(broken, ['dark', 'light'])).toBe('dark');
    expect(() => persistTheme(broken, 'light')).not.toThrow();
  });

  test('persist writes under the shared key', () => {
    const seen: [string, string][] = [];
    persistTheme({ setItem: (k, v) => void seen.push([k, v]) }, 'light');
    expect(seen).toEqual([['theme.foxpipo', 'light']]);
  });
});
