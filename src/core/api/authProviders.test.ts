import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { fetchAuthProviders, resetAuthProvidersForTests } from './supabase';

beforeEach(() => {
  resetAuthProvidersForTests();
  vi.stubEnv('VITE_SUPABASE_URL', 'https://p.supabase.test');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test('Google is offered only when the project says it is enabled, and the anon key is the only credential sent', async () => {
  const fetchMock = vi.fn(
    async () => new Response(JSON.stringify({ external: { google: true, github: false } })),
  );
  vi.stubGlobal('fetch', fetchMock);
  expect(await fetchAuthProviders()).toEqual({ google: true });
  expect(fetchMock).toHaveBeenCalledWith('https://p.supabase.test/auth/v1/settings', {
    headers: { apikey: 'anon' },
  });
  expect(await fetchAuthProviders()).toEqual({ google: true });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('disabled, broken or unreachable means no Google button, and a failure is retried later', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify({ external: { google: false } }))),
  );
  expect(await fetchAuthProviders()).toEqual({ google: false });
  resetAuthProvidersForTests();
  const bad = vi.fn(async () => new Response('no', { status: 500 }));
  vi.stubGlobal('fetch', bad);
  expect(await fetchAuthProviders()).toEqual({ google: false });
  expect(await fetchAuthProviders()).toEqual({ google: false });
  expect(bad).toHaveBeenCalledTimes(2);
});

test('without a configured project nothing is requested', async () => {
  vi.stubEnv('VITE_SUPABASE_URL', '');
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  expect(await fetchAuthProviders()).toEqual({ google: false });
  expect(fetchMock).not.toHaveBeenCalled();
});
