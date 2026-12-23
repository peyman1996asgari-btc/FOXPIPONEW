import type { SupabaseClient } from '@supabase/supabase-js';
import { afterEach, describe, expect, test } from 'vitest';
import { AppError } from '@/core/api/errors';
import { setSupabaseForTests } from '@/core/api/supabase';
import { createModuleStateLoader, parseModuleStateRows } from './stateLoader';

afterEach(() => setSupabaseForTests(undefined));

const row = (extra: object = {}) => ({
  module_id: 'journal',
  status: 'enabled',
  message: null,
  eta: null,
  ...extra,
});

/** Only the chain the loader uses: from(table).select(columns). */
function fakeClient(result: { data: unknown; error: unknown }, seen: string[] = []) {
  return {
    from: (table: string) => ({
      select: (columns: string) => {
        seen.push(`${table}:${columns}`);
        return Promise.resolve(result);
      },
    }),
  } as unknown as SupabaseClient;
}

describe('parseModuleStateRows', () => {
  test('maps the three statuses and the bilingual message to camelCase', () => {
    const rows = parseModuleStateRows([
      row(),
      row({
        module_id: 'sessions',
        status: 'updating',
        message: { fa: 'به‌زودی', en: 'Soon' },
        eta: '2026-12-21T10:00:00Z',
      }),
    ]);
    expect(rows).toEqual([
      { moduleId: 'journal', status: 'enabled', message: null, eta: null },
      {
        moduleId: 'sessions',
        status: 'updating',
        message: { fa: 'به‌زودی', en: 'Soon' },
        eta: '2026-12-21T10:00:00Z',
      },
    ]);
  });

  test.each([
    ['an unknown status', row({ status: 'maintenance' })],
    ['a bad module id', row({ module_id: 'Bad Id' })],
    ['a message missing one language', row({ message: { fa: 'x' } })],
    ['a message over 280 characters', row({ message: { fa: 'x'.repeat(281), en: 'y' } })],
  ])('rejects %s, so the last known rows stay', (_name, bad) => {
    expect(() => parseModuleStateRows([row(), bad])).toThrow(AppError);
  });

  test('rejects something that is not a list', () => {
    expect(() => parseModuleStateRows({ rows: [] })).toThrow(AppError);
  });
});

describe('createModuleStateLoader', () => {
  test('is null when Supabase is not configured', () => {
    setSupabaseForTests(null);
    expect(createModuleStateLoader()).toBeNull();
  });

  test('reads only the four public columns of module_state', async () => {
    const seen: string[] = [];
    setSupabaseForTests(fakeClient({ data: [row()], error: null }, seen));
    const loader = createModuleStateLoader()!;
    await expect(loader()).resolves.toHaveLength(1);
    expect(seen).toEqual(['module_state:module_id,status,message,eta']);
  });

  test('a database error becomes an AppError, a network failure becomes NETWORK', async () => {
    setSupabaseForTests(fakeClient({ data: null, error: { code: '42501', message: 'denied' } }));
    await expect(createModuleStateLoader()!()).rejects.toMatchObject({ code: 'FORBIDDEN' });
    setSupabaseForTests({
      from: () => ({ select: () => Promise.reject(new TypeError('Failed to fetch')) }),
    } as unknown as SupabaseClient);
    await expect(createModuleStateLoader()!()).rejects.toMatchObject({ code: 'NETWORK' });
  });
});
