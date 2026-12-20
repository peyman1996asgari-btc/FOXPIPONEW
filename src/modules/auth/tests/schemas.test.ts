import { describe, expect, test } from 'vitest';
import { fieldErrors, forgotSchema, loginSchema, registerSchema, resetSchema } from '../data/auth.schemas';

const errorsOf = (r: { success: boolean; error?: Parameters<typeof fieldErrors>[0] }) =>
  r.success ? {} : fieldErrors(r.error!);

describe('password rule: 10 to 72 characters, no mixing rule', () => {
  const base = { email: 'a@example.test', confirm: '' };
  test('9 is too short, 10 is fine, 72 is fine, 73 is too long', () => {
    const check = (password: string) =>
      errorsOf(registerSchema.safeParse({ ...base, password, confirm: password }));
    expect(check('a'.repeat(9))).toEqual({ password: 'passwordShort' });
    expect(check('a'.repeat(10))).toEqual({});
    expect(check('a'.repeat(72))).toEqual({});
    expect(check('a'.repeat(73))).toEqual({ password: 'passwordLong' });
  });

  test('no uppercase or symbol is required', () => {
    expect(
      errorsOf(registerSchema.safeParse({ ...base, password: 'alllowercase', confirm: 'alllowercase' })),
    ).toEqual({});
  });

  test('the repeat must match', () => {
    expect(
      errorsOf(registerSchema.safeParse({ ...base, password: 'longenough1', confirm: 'longenough2' })),
    ).toEqual({ confirm: 'passwordMismatch' });
    expect(errorsOf(resetSchema.safeParse({ password: 'longenough1', confirm: 'other' }))).toEqual({
      confirm: 'passwordMismatch',
    });
  });
});

describe('email and login', () => {
  test('an invalid or empty email is reported with i18n keys, not text', () => {
    expect(errorsOf(forgotSchema.safeParse({ email: 'nope' }))).toEqual({ email: 'emailInvalid' });
    expect(errorsOf(forgotSchema.safeParse({ email: '  ' }))).toEqual({ email: 'required' });
  });

  test('login does not judge the password length, so a wrong answer looks the same for everyone', () => {
    expect(errorsOf(loginSchema.safeParse({ email: 'a@example.test', password: 'x' }))).toEqual({});
    expect(errorsOf(loginSchema.safeParse({ email: 'a@example.test', password: '' }))).toEqual({
      password: 'required',
    });
  });
});
