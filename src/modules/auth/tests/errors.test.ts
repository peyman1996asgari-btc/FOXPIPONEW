import { describe, expect, test } from 'vitest';
import { AppError, toAppError } from '@/core/api/errors';

describe('toAppError', () => {
  test('network failures', () => {
    expect(toAppError(new TypeError('Failed to fetch')).code).toBe('NETWORK');
    expect(toAppError({ name: 'AuthRetryableFetchError' }).code).toBe('NETWORK');
  });
  test('rate limits', () => {
    expect(toAppError({ status: 429 }).code).toBe('RATE_LIMITED');
    expect(toAppError({ code: 'over_email_send_rate_limit' }).code).toBe('RATE_LIMITED');
  });
  test('row level security (42501) is FORBIDDEN', () => {
    expect(toAppError({ code: '42501' }).code).toBe('FORBIDDEN');
  });
  test('a wrong answer from the auth server is AUTH_REQUIRED, anything else UNKNOWN', () => {
    expect(toAppError({ name: 'AuthApiError', status: 400, code: 'invalid_credentials' }).code).toBe(
      'AUTH_REQUIRED',
    );
    expect(toAppError(new Error('boom')).code).toBe('UNKNOWN');
    expect(toAppError(null).code).toBe('UNKNOWN');
  });
  test('an AppError passes through unchanged', () => {
    const e = new AppError('NOT_FOUND');
    expect(toAppError(e)).toBe(e);
  });
});
