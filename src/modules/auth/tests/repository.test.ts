import { afterEach, describe, expect, test } from 'vitest';
import { setSupabaseForTests } from '@/core/api/supabase';
import {
  loadRoles,
  requestPasswordReset,
  resendSignupEmail,
  signIn,
  signOut,
  signUp,
  updatePassword,
} from '../data/auth.repository';
import { fakeSupabase } from './fakeSupabase';

afterEach(() => setSupabaseForTests(undefined));

describe('auth repository', () => {
  test('signIn returns the session and sends the email and password', async () => {
    const fake = fakeSupabase();
    setSupabaseForTests(fake.client);
    const session = await signIn('a@example.test', 'secret-password');
    expect(session.user.id).toBe('u1');
    expect(fake.calls[0]).toEqual({
      method: 'signInWithPassword',
      args: [{ email: 'a@example.test', password: 'secret-password' }],
    });
  });

  test('a wrong password becomes AUTH_REQUIRED, never the raw server message', async () => {
    const fake = fakeSupabase();
    fake.state.signInError = {
      name: 'AuthApiError',
      status: 400,
      message: 'Invalid login credentials',
      code: 'invalid_credentials',
    };
    setSupabaseForTests(fake.client);
    await expect(signIn('a@example.test', 'wrong')).rejects.toMatchObject({ code: 'AUTH_REQUIRED' });
  });

  test('a network failure becomes NETWORK', async () => {
    const fake = fakeSupabase();
    fake.state.signInError = { name: 'AuthRetryableFetchError', message: 'fetch failed' };
    setSupabaseForTests(fake.client);
    await expect(signIn('a@example.test', 'x')).rejects.toMatchObject({ code: 'NETWORK' });
  });

  test('without Supabase settings every call fails with UNKNOWN instead of crashing', async () => {
    setSupabaseForTests(null);
    await expect(signIn('a@example.test', 'x')).rejects.toMatchObject({ code: 'UNKNOWN' });
    expect(await loadRoles('u1')).toBeNull();
  });

  test('signUp passes the redirect address; resend, reset and update use the right calls', async () => {
    const fake = fakeSupabase();
    setSupabaseForTests(fake.client);
    await signUp('a@example.test', 'long-enough-1', 'https://x.test/auth/login');
    await resendSignupEmail('a@example.test', 'https://x.test/auth/login');
    await requestPasswordReset('a@example.test', 'https://x.test/auth/reset-password');
    await updatePassword('new-long-password');
    await signOut();
    expect(fake.calls.map((c) => c.method)).toEqual([
      'signUp',
      'resend',
      'resetPasswordForEmail',
      'updateUser',
      'signOut',
    ]);
    expect(fake.calls[0]!.args[0]).toMatchObject({
      options: { emailRedirectTo: 'https://x.test/auth/login' },
    });
    expect(fake.calls[2]!.args[1]).toEqual({ redirectTo: 'https://x.test/auth/reset-password' });
  });

  test('roles: only admin and owner are kept; the user id is asked for; a failed read is told apart from no roles', async () => {
    const fake = fakeSupabase();
    fake.state.roles = ['admin', 'bogus', 'owner'];
    setSupabaseForTests(fake.client);
    expect(await loadRoles('u1')).toEqual(['admin', 'owner']);
    expect(fake.calls[0]).toEqual({ method: 'from.select.eq', args: ['user_roles', 'user_id', 'u1'] });
    fake.state.rolesError = { code: '42501' };
    expect(await loadRoles('u1')).toBeNull();
  });

  test('a restricted admin loses the admin role; an owner never does; a failed check keeps the roles', async () => {
    const fake = fakeSupabase();
    setSupabaseForTests(fake.client);
    fake.state.roles = ['admin'];
    fake.state.restricted = true;
    expect(await loadRoles('u1')).toEqual([]);
    fake.state.restricted = false;
    expect(await loadRoles('u1')).toEqual(['admin']);
    fake.state.restrictionError = { code: 'PGRST205' };
    expect(await loadRoles('u1')).toEqual(['admin']);
    fake.state.restrictionError = null;
    fake.state.roles = ['owner'];
    fake.state.restricted = true;
    fake.calls.length = 0;
    expect(await loadRoles('u1')).toEqual(['owner']);
    expect(fake.calls.map((c) => c.args[0])).toEqual(['user_roles']);
  });
});
