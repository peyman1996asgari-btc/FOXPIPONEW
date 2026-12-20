import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { setSupabaseForTests } from '@/core/api/supabase';
import { bus, clearBusForTests } from '@/core/events/bus';
import { getSession } from '@/core/session/store';
import { applySession, clearRecovery, isRecoveryActive, startAuthSync } from '../auth.session';
import { fakeSupabase, sessionOf } from './fakeSupabase';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  setSupabaseForTests(undefined);
  clearBusForTests();
  clearRecovery();
});

const flush = () => vi.advanceTimersByTimeAsync(5);

describe('session sync', () => {
  test('registers exactly one listener and removes it on stop', () => {
    const fake = fakeSupabase();
    setSupabaseForTests(fake.client);
    const stop = startAuthSync();
    expect(fake.listenerCount()).toBe(1);
    stop();
    expect(fake.listenerCount()).toBe(0);
  });

  test('without Supabase settings the app becomes signed out at once', () => {
    setSupabaseForTests(null);
    startAuthSync();
    expect(getSession().status).toBe('anonymous');
  });

  test('a sign-in event gives an authenticated session with the roles from user_roles', async () => {
    const fake = fakeSupabase();
    fake.state.roles = ['admin'];
    setSupabaseForTests(fake.client);
    startAuthSync();
    fake.emit('SIGNED_IN', sessionOf('u9', 'nine@example.test'));
    await flush();
    expect(getSession()).toEqual({
      status: 'authenticated',
      user: { id: 'u9', email: 'nine@example.test' },
      roles: ['admin'],
    });
  });

  test('the first answer without a session means signed out; sign-out clears the session', async () => {
    const fake = fakeSupabase();
    setSupabaseForTests(fake.client);
    startAuthSync();
    fake.emit('INITIAL_SESSION', null);
    await flush();
    expect(getSession().status).toBe('anonymous');
    fake.emit('SIGNED_IN', sessionOf('u1'));
    await flush();
    expect(getSession().status).toBe('authenticated');
    fake.emit('SIGNED_OUT', null);
    await flush();
    expect(getSession().status).toBe('anonymous');
  });

  test('session.changed is announced once per real change, not for a repeated token refresh', async () => {
    const fake = fakeSupabase();
    setSupabaseForTests(fake.client);
    const seen: (string | null)[] = [];
    bus.on('session.changed', (p) => seen.push(p.userId));
    startAuthSync();
    fake.emit('SIGNED_IN', sessionOf('u1'));
    await flush();
    fake.emit('TOKEN_REFRESHED', sessionOf('u1'));
    await flush();
    fake.emit('SIGNED_OUT', null);
    await flush();
    expect(seen).toEqual(['u1', null]);
  });

  test('a failed roles read still signs the person in, without roles', async () => {
    const fake = fakeSupabase();
    fake.state.rolesError = { code: '42501' };
    setSupabaseForTests(fake.client);
    await applySession(sessionOf('u1'));
    expect(getSession()).toMatchObject({ status: 'authenticated', roles: [] });
  });

  test('the password recovery event opens the reset page; sign-out closes it', async () => {
    const fake = fakeSupabase();
    setSupabaseForTests(fake.client);
    startAuthSync();
    expect(isRecoveryActive()).toBe(false);
    fake.emit('PASSWORD_RECOVERY', sessionOf('u1'));
    expect(isRecoveryActive()).toBe(true);
    fake.emit('SIGNED_OUT', null);
    expect(isRecoveryActive()).toBe(false);
  });
});
