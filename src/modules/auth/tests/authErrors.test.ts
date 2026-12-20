import { afterEach, describe, expect, test, vi } from 'vitest';
import { AppError } from '@/core/api/errors';
import { classifyAuthError, logAuthFailure } from '../auth.errors';

const api = (code: string, status: number, extra: object = {}) => ({
  name: 'AuthApiError',
  code,
  status,
  message: `m:${code}`,
  ...extra,
});

afterEach(() => vi.restoreAllMocks());

describe('classifyAuthError: the real reason, from what Supabase answered', () => {
  test.each([
    ['invalid_credentials', 400, 'INVALID_CREDENTIALS'],
    ['email_not_confirmed', 400, 'EMAIL_NOT_CONFIRMED'],
    ['user_already_exists', 422, 'ACCOUNT_EXISTS'],
    ['email_exists', 422, 'ACCOUNT_EXISTS'],
    ['same_password', 422, 'SAME_PASSWORD'],
    ['email_address_invalid', 400, 'EMAIL_INVALID'],
    ['over_email_send_rate_limit', 429, 'RATE_LIMITED'],
    ['over_request_rate_limit', 429, 'RATE_LIMITED'],
    ['captcha_failed', 400, 'CAPTCHA_FAILED'],
    ['signup_disabled', 422, 'SIGNUP_DISABLED'],
    ['email_provider_disabled', 422, 'SIGNUP_DISABLED'],
    ['otp_expired', 403, 'SESSION_EXPIRED'],
    ['session_not_found', 403, 'SESSION_EXPIRED'],
  ])('%s (%i) is %s', (code, status, reason) => {
    expect(classifyAuthError(api(code, status)).reason).toBe(reason);
  });

  test('a weak password keeps the reasons the server gave', () => {
    const failure = classifyAuthError({
      name: 'AuthWeakPasswordError',
      code: 'weak_password',
      status: 422,
      reasons: ['length', 'characters'],
    });
    expect(failure).toEqual({ reason: 'WEAK_PASSWORD', weakReasons: ['length', 'characters'] });
  });

  test('network problems', () => {
    expect(classifyAuthError(new TypeError('Failed to fetch')).reason).toBe('NETWORK');
    expect(
      classifyAuthError({ name: 'AuthRetryableFetchError', status: 0, message: 'fetch failed' }).reason,
    ).toBe('NETWORK');
  });

  test('a server failure and an unknown failure get a reference the person can quote', () => {
    const server = classifyAuthError(api('unexpected_failure', 500));
    const unknown = classifyAuthError(new Error('boom'));
    expect(server.reason).toBe('SERVER');
    expect(unknown.reason).toBe('UNKNOWN');
    for (const f of [server, unknown]) expect(f.ref).toMatch(/^E-[0-9A-F]{6}$/);
  });

  test('known reasons need no reference', () => {
    expect(classifyAuthError(api('invalid_credentials', 400)).ref).toBeUndefined();
  });

  test('missing Supabase settings are told apart from every other failure', () => {
    expect(classifyAuthError(new AppError('UNKNOWN', 'NOT_CONFIGURED')).reason).toBe('NOT_CONFIGURED');
  });

  test('an AppError is unwrapped to the real cause', () => {
    expect(classifyAuthError(new AppError('AUTH_REQUIRED', api('email_not_confirmed', 400))).reason).toBe(
      'EMAIL_NOT_CONFIRMED',
    );
  });
});

describe('logAuthFailure', () => {
  test('writes the technical cause to the console and never a password or token', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const raw = { ...api('weak_password', 422), password: 'SECRET-PASSWORD-1', access_token: 'tok' };
    logAuthFailure('signUp', raw, classifyAuthError(raw));
    const written = JSON.stringify(spy.mock.calls);
    expect(written).toContain('weak_password');
    expect(written).toContain('signUp');
    expect(written).not.toContain('SECRET-PASSWORD-1');
    expect(written).not.toContain('tok');
  });
});
