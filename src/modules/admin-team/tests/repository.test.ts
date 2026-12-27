import { afterEach, expect, test } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseForTests } from '@/core/api/supabase';
import { listAdmins, setRestricted } from '../data/team.repository';

afterEach(() => setSupabaseForTests(undefined));

const fake = (result: { data?: unknown; error?: unknown }, calls: unknown[][] = []) => {
  setSupabaseForTests({
    rpc: async (...a: unknown[]) => (
      calls.push(a),
      { data: result.data ?? null, error: result.error ?? null }
    ),
  } as unknown as SupabaseClient);
  return calls;
};

test('lists admins and drops malformed rows', async () => {
  fake({
    data: [
      {
        user_id: 'a',
        display_name: null,
        email_hint: 'a***@x.t',
        restricted: false,
        restricted_at: null,
        reason: null,
      },
      { user_id: 5 },
    ],
  });
  expect(await listAdmins()).toHaveLength(1);
});

test('non-owner gets FORBIDDEN from the server', async () => {
  fake({ error: { code: '42501' } });
  await expect(listAdmins()).rejects.toMatchObject({ code: 'FORBIDDEN' });
  await expect(setRestricted('a', true, '')).rejects.toMatchObject({ code: 'FORBIDDEN' });
});

test('the reason is trimmed, cut at 200 characters, and empty becomes null', async () => {
  const calls = fake({});
  await setRestricted('a', true, '  ' + 'x'.repeat(300));
  expect(calls[0]).toEqual([
    'admin_team_set_restricted',
    { target: 'a', should_restrict: true, note: 'x'.repeat(200) },
  ]);
  await setRestricted('a', false, '   ');
  expect((calls[1]![1] as { note: unknown }).note).toBeNull();
});
