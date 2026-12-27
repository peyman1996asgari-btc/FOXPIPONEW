import { afterEach, expect, test } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseForTests } from '@/core/api/supabase';
import { changePassword, loadAccountInfo, removeAvatarObject, saveProfile } from '../data/account.repository';

afterEach(() => setSupabaseForTests(undefined));

function table(result: { data?: unknown; error?: unknown }) {
  const b: Record<string, unknown> = {};
  for (const m of ['select', 'update', 'eq', 'maybeSingle']) b[m] = () => b;
  b.then = (res: (v: unknown) => unknown) => res({ data: result.data ?? null, error: result.error ?? null });
  return b;
}

test('saving a profile returns what the database holds; zero changed rows is FORBIDDEN', async () => {
  setSupabaseForTests({
    from: () =>
      table({
        data: [
          {
            display_name: 'A',
            first_name: null,
            last_name: null,
            avatar_type: null,
            avatar_preset: null,
            avatar_path: null,
          },
        ],
      }),
  } as unknown as SupabaseClient);
  expect((await saveProfile('u', { display_name: 'A' })).displayName).toBe('A');
  setSupabaseForTests({ from: () => table({ data: [] }) } as unknown as SupabaseClient);
  await expect(saveProfile('u', { display_name: 'A' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
});

test('password change sends the nonce only when there is one', async () => {
  const sent: unknown[] = [];
  setSupabaseForTests({
    auth: { updateUser: async (a: unknown) => (sent.push(a), { error: null }) },
  } as unknown as SupabaseClient);
  await changePassword('p'.repeat(12));
  await changePassword('p'.repeat(12), '123456');
  expect(sent).toEqual([{ password: 'p'.repeat(12) }, { password: 'p'.repeat(12), nonce: '123456' }]);
});

test('the account info reports verification and sign-in methods', async () => {
  setSupabaseForTests({
    auth: {
      getUser: async () => ({
        data: {
          user: {
            email: 'a@b.c',
            email_confirmed_at: '2026-01-01',
            identities: [{ provider: 'email' }, { provider: 'google' }],
          },
        },
        error: null,
      }),
    },
  } as unknown as SupabaseClient);
  expect(await loadAccountInfo()).toEqual({
    email: 'a@b.c',
    emailConfirmed: true,
    providers: ['email', 'google'],
  });
});

test('removing a leftover avatar object never throws', async () => {
  setSupabaseForTests({
    storage: {
      from: () => ({
        remove: async () => {
          throw new Error('down');
        },
      }),
    },
  } as unknown as SupabaseClient);
  await expect(removeAvatarObject('u/avatar-aa.webp')).resolves.toBeUndefined();
});
