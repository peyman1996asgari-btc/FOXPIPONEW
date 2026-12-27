import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

const bootSource = readFileSync('public/boot.js', 'utf8');
const indexHtml = readFileSync('index.html', 'utf8');

interface Result {
  theme: string;
  lang: string;
  dir: string;
  themeColor: string | undefined;
}

/** Runs public/boot.js against a fake page and returns what it wrote on <html>. */
function runBoot(opts: {
  stored?: Record<string, string>;
  themes?: string | null;
  storageThrows?: boolean;
}): Result {
  const attrs: Record<string, string> = { 'data-theme': 'dark' };
  if (opts.themes !== null) attrs['data-themes'] = opts.themes ?? 'dark,light';
  const meta = { content: '#090b1c', setAttribute: (_: string, v: string) => (meta.content = v) };
  const root = {
    lang: 'fa',
    dir: 'rtl',
    getAttribute: (k: string) => attrs[k] ?? null,
    setAttribute: (k: string, v: string) => void (attrs[k] = v),
  };
  const storage = {
    getItem: (k: string) => {
      if (opts.storageThrows) throw new Error('blocked');
      return opts.stored?.[k] ?? null;
    },
  };
  const fakeWindow = {
    get localStorage() {
      if (opts.storageThrows) throw new Error('blocked');
      return storage;
    },
  };
  const fakeDocument = { documentElement: root, querySelector: () => meta };
  new Function('window', 'document', bootSource)(fakeWindow, fakeDocument);
  return { theme: attrs['data-theme']!, lang: root.lang, dir: root.dir, themeColor: meta.content };
}

describe('public/boot.js (runs before the first paint)', () => {
  test('nothing saved: dark, Persian, right-to-left', () => {
    expect(runBoot({})).toMatchObject({ theme: 'dark', lang: 'fa', dir: 'rtl', themeColor: '#090b1c' });
  });

  test('saved light and English are applied at once, with the matching browser color', () => {
    expect(runBoot({ stored: { 'theme.foxpipo': 'light', 'locale.foxpipo': 'en' } })).toMatchObject({
      theme: 'light',
      lang: 'en',
      dir: 'ltr',
      themeColor: '#aeb5da',
    });
  });

  test('with the light theme turned off a saved "light" is ignored', () => {
    expect(runBoot({ stored: { 'theme.foxpipo': 'light' }, themes: 'dark' }).theme).toBe('dark');
  });

  test('junk values fall back to dark and Persian', () => {
    expect(runBoot({ stored: { 'theme.foxpipo': 'blue', 'locale.foxpipo': 'de' } })).toMatchObject({
      theme: 'dark',
      lang: 'fa',
      dir: 'rtl',
    });
  });

  test('blocked storage never throws and keeps the defaults', () => {
    expect(runBoot({ storageThrows: true })).toMatchObject({ theme: 'dark', lang: 'fa', dir: 'rtl' });
  });
});

describe('index.html', () => {
  test('loads boot.js as a plain script in <head>, before the app bundle', () => {
    const head = indexHtml.slice(0, indexHtml.indexOf('</head>'));
    expect(head).toMatch(/<script src="%BASE_URL%boot\.js"><\/script>/);
    expect(indexHtml.indexOf('boot.js')).toBeLessThan(indexHtml.indexOf('/src/app/main.tsx'));
  });

  test('carries the dark, Persian defaults; only the dark theme is allowed for now', () => {
    expect(indexHtml).toMatch(/<html lang="fa" dir="rtl" data-theme="dark" data-themes="dark,light">/);
  });
});
