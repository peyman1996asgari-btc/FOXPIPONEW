import { describe, expect, test } from 'vitest';
import { normalizePath } from '../lib/path';
import { resetVisitorForTests, trackingAllowed, visitorId } from '../lib/visitor';

describe('normalizePath', () => {
  test('keeps ordinary paths and strips the base', () => {
    expect(normalizePath('/')).toBe('/');
    expect(normalizePath('/app/journal')).toBe('/app/journal');
    expect(normalizePath('/foxpipo/app/journal', '/foxpipo/')).toBe('/app/journal');
    expect(normalizePath('/foxpipo/', '/foxpipo/')).toBe('/');
  });
  test('ids never reach the database', () => {
    expect(normalizePath('/app/journal/123e4567-e89b-12d3-a456-426614174000')).toBe('/app/journal/:id');
    expect(normalizePath('/app/journal/9876543')).toBe('/app/journal/:id');
  });
  test('admin pages are never counted', () => {
    expect(normalizePath('/admin')).toBeNull();
    expect(normalizePath('/admin/analytics')).toBeNull();
    expect(normalizePath('/administrator')).toBe('/administrator');
  });
  test('odd characters and long paths are dropped', () => {
    expect(normalizePath('/a b')).toBeNull();
    expect(normalizePath('/' + 'x'.repeat(130))).toBeNull();
    expect(normalizePath('/q?email=a@b.c')).toBe('/q');
  });
});

describe('visitor id and consent signals', () => {
  test('a stored id is reused; a broken one is replaced', () => {
    resetVisitorForTests();
    const store: Record<string, string> = {};
    const storage = {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => void (store[k] = v),
    };
    const a = visitorId(storage);
    expect(a).toMatch(/^[0-9a-f-]{36}$/);
    expect(visitorId(storage)).toBe(a);
    store['visitor.foxpipo'] = 'user@example.com';
    resetVisitorForTests();
    expect(visitorId(storage)).toMatch(/^[0-9a-f-]{36}$/);
    expect(visitorId(storage)).not.toContain('@');
  });
  test('storage that throws still gives an id', () => {
    resetVisitorForTests();
    const bad = {
      getItem: () => {
        throw new Error('x');
      },
      setItem: () => {
        throw new Error('x');
      },
    };
    expect(visitorId(bad)).toMatch(/^[0-9a-f-]{36}$/);
  });
  test('Do Not Track and Global Privacy Control switch counting off', () => {
    expect(trackingAllowed({ doNotTrack: '1' })).toBe(false);
    expect(trackingAllowed({ doNotTrack: null, globalPrivacyControl: true })).toBe(false);
    expect(trackingAllowed({ doNotTrack: '0' })).toBe(true);
    expect(trackingAllowed({ doNotTrack: null })).toBe(true);
  });
});
