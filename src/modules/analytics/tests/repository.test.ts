import { afterEach, expect, test } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseForTests } from '@/core/api/supabase';
import { loadSummary, noteSession, trackView } from '../data/analytics.repository';

afterEach(() => setSupabaseForTests(undefined));
const rpc = (impl: (n: string, a?: unknown) => unknown) =>
  setSupabaseForTests({ rpc: async (n: string, a?: unknown) => impl(n, a) } as unknown as SupabaseClient);

test('the summary call sends the range and bucket, and a non-admin gets FORBIDDEN', async () => {
  const seen: unknown[] = [];
  rpc((n, a) => (seen.push([n, a]), { data: null, error: { code: '42501' } }));
  await expect(loadSummary(30, 'day')).rejects.toMatchObject({ code: 'FORBIDDEN' });
  expect(seen[0]).toEqual(['analytics_summary', { p_range_days: 30, p_bucket: 'day' }]);
});

test('counting never throws, whatever happens', async () => {
  rpc(() => {
    throw new Error('offline');
  });
  await expect(trackView('/x', 'v')).resolves.toBeUndefined();
  await expect(noteSession()).resolves.toBe(false);
  setSupabaseForTests(null);
  await expect(trackView('/x', 'v')).resolves.toBeUndefined();
});

test('only the path and the random visitor id are sent', async () => {
  const seen: unknown[] = [];
  rpc((n, a) => (seen.push([n, a]), { error: null }));
  await trackView('/app', 'abc');
  expect(seen[0]).toEqual(['analytics_track_view', { p_path: '/app', p_visitor: 'abc' }]);
});
