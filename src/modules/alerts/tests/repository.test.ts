import { afterEach, expect, test } from 'vitest';
import { setSupabaseForTests } from '@/core/api/supabase';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  insertAlert,
  loadAlertPrefs,
  markAnnouncementsRead,
  saveAlertPrefs,
  setAnnouncementArchived,
} from '../data/alerts.repository';

afterEach(() => setSupabaseForTests(undefined));

/** A chainable fake: every builder method returns the same object, and awaiting it gives `result`. */
function fake(result: { data?: unknown; error?: unknown }, calls: Array<[string, unknown[]]> = []) {
  const builder: Record<string, unknown> = {};
  for (const m of ['select', 'insert', 'upsert', 'update', 'eq', 'in', 'is', 'order', 'limit', 'maybeSingle'])
    builder[m] = (...args: unknown[]) => {
      calls.push([m, args]);
      return builder;
    };
  builder.then = (res: (v: unknown) => unknown) =>
    res({ data: result.data ?? null, error: result.error ?? null });
  const client = {
    from: (t: string) => {
      calls.push(['from', [t]]);
      return builder;
    },
    rpc: (n: string, a: unknown) => {
      calls.push(['rpc', [n, a]]);
      return Promise.resolve({ data: null, error: result.error ?? null });
    },
  } as unknown as SupabaseClient;
  setSupabaseForTests(client);
  return calls;
}

test('an alert with a dedupe key is an upsert that ignores duplicates; without one it is a plain insert', async () => {
  let calls = fake({});
  await insertAlert({ moduleId: 'journal', severity: 'info', messageKey: 'a:b', params: {}, dedupeKey: 'k' });
  expect(calls.find(([m]) => m === 'upsert')?.[1][1]).toEqual({
    onConflict: 'user_id,dedupe_key',
    ignoreDuplicates: true,
  });
  calls = fake({});
  await insertAlert({ moduleId: 'journal', severity: 'info', messageKey: 'a:b', params: {} });
  expect(calls.some(([m]) => m === 'insert')).toBe(true);
});

test('archiving that changed zero rows is FORBIDDEN, never a silent success', async () => {
  fake({ data: [] });
  await expect(setAnnouncementArchived('x', true)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  fake({ data: [{ id: 'x' }] });
  await expect(setAnnouncementArchived('x', true)).resolves.toBeUndefined();
});

test('database errors become AppError', async () => {
  fake({ error: { code: '42501' } });
  await expect(markAnnouncementsRead(['a'])).rejects.toMatchObject({ code: 'FORBIDDEN' });
});

test('preferences are read tolerant and saved through the set_preference function', async () => {
  fake({ data: { preferences: { alerts: { sound: 'critical', badge: false } } } });
  expect(await loadAlertPrefs('u')).toEqual({ sound: 'critical', badge: false });
  fake({ data: null });
  expect(await loadAlertPrefs('u')).toEqual({ sound: 'off', badge: true });
  const calls = fake({});
  await saveAlertPrefs({ sound: 'all', badge: true });
  expect(calls).toContainEqual([
    'rpc',
    ['set_preference', { pref_key: 'alerts', pref_value: { sound: 'all', badge: true } }],
  ]);
});
