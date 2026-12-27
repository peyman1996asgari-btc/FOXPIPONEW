import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { classifyAuthError } from '../auth.errors';
import { CaptchaField } from '../components/CaptchaField';
import { captchaRequiredError } from '../lib/captcha';
import { setSupabaseForTests } from '@/core/api/supabase';
import { signIn, signUp, requestPasswordReset, resendSignupEmail } from '../data/auth.repository';
import { fakeSupabase } from './fakeSupabase';

afterEach(() => {
  vi.unstubAllEnvs();
  setSupabaseForTests(undefined);
});

describe('bot check is off without a site key', () => {
  test('the field renders nothing', () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', '');
    const state = {
      enabled: false,
      token: null,
      setToken: () => undefined,
      resetKey: 0,
      reset: () => undefined,
      run: async <T,>(a: (t?: string) => Promise<T>) => a(),
    };
    expect(renderToString(<CaptchaField captcha={state} />)).toBe('');
  });
});

describe('the token reaches Supabase, and only when there is one', () => {
  test('with a token', async () => {
    const fake = fakeSupabase();
    setSupabaseForTests(fake.client);
    await signIn('a@b.c', 'password-long-1', 'tok');
    await signUp('a@b.c', 'password-long-1', 'https://x/', 'tok');
    await resendSignupEmail('a@b.c', 'https://x/', 'tok');
    await requestPasswordReset('a@b.c', 'https://x/', 'tok');
    const by = (m: string) => fake.calls.find((c) => c.method === m)!.args;
    expect(by('signInWithPassword')[0]).toMatchObject({ options: { captchaToken: 'tok' } });
    expect(by('signUp')[0]).toMatchObject({ options: { captchaToken: 'tok' } });
    expect(by('resend')[0]).toMatchObject({ options: { captchaToken: 'tok' } });
    expect(by('resetPasswordForEmail')[1]).toMatchObject({ captchaToken: 'tok' });
  });
  test('without a token nothing extra is sent', async () => {
    const fake = fakeSupabase();
    setSupabaseForTests(fake.client);
    await signIn('a@b.c', 'password-long-1');
    expect(fake.calls[0]!.args[0]).toEqual({ email: 'a@b.c', password: 'password-long-1' });
  });
});

describe('failure paths', () => {
  test('a missing token and a server refusal both read as CAPTCHA_FAILED', () => {
    expect(classifyAuthError(captchaRequiredError()).reason).toBe('CAPTCHA_FAILED');
    expect(classifyAuthError({ name: 'AuthApiError', code: 'captcha_failed', status: 400 }).reason).toBe(
      'CAPTCHA_FAILED',
    );
  });
});
