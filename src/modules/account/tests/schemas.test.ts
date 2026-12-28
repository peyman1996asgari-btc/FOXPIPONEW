import { describe, expect, test } from 'vitest';
import { EMPTY_PROFILE, passwordFormSchema, profileFormSchema, toProfile } from '../data/account.schemas';
import { foxChoices, foxId, parseFox } from '@/shared/brand/fox';

describe('profile form', () => {
  test('names are optional, trimmed, ≤60 and free of control characters', () => {
    expect(profileFormSchema.safeParse({ displayName: '', firstName: '', lastName: '' }).success).toBe(true);
    expect(
      profileFormSchema.safeParse({ displayName: 'x'.repeat(61), firstName: '', lastName: '' }).success,
    ).toBe(false);
    expect(
      profileFormSchema.safeParse({ displayName: 'a\u0000b', firstName: '', lastName: '' }).success,
    ).toBe(false);
    expect(profileFormSchema.parse({ displayName: '  علی  ', firstName: '', lastName: '' }).displayName).toBe(
      'علی',
    );
  });
});

describe('password form', () => {
  test('length and match', () => {
    expect(passwordFormSchema.safeParse({ password: 'short', confirm: 'short' }).success).toBe(false);
    expect(
      passwordFormSchema.safeParse({ password: 'a-long-enough-pass', confirm: 'different-pass' }).success,
    ).toBe(false);
    expect(
      passwordFormSchema.safeParse({ password: 'a-long-enough-pass', confirm: 'a-long-enough-pass' }).success,
    ).toBe(true);
  });
});

test('a profile row becomes a profile; garbage becomes the empty profile', () => {
  expect(
    toProfile({
      display_name: 'A',
      first_name: null,
      last_name: null,
      avatar_type: 'preset',
      avatar_preset: 'rings-blue',
      avatar_path: null,
    }),
  ).toMatchObject({ displayName: 'A', avatarType: 'preset', avatarPreset: 'rings-blue' });
  expect(toProfile(null)).toEqual(EMPTY_PROFILE);
});

describe('fox avatars', () => {
  test('offers different foxes whose ids satisfy the database pattern', () => {
    const ids = foxChoices('user-1', 0, 16);
    expect(new Set(ids).size).toBe(16);
    for (const id of ids) {
      expect(id).toMatch(/^[a-z0-9-]{1,32}$/);
      expect(foxId(parseFox(id)!)).toBe(id);
    }
    expect(foxChoices('user-1', 0, 16)).toEqual(ids);
    expect(foxChoices('user-1', 1, 16)).not.toEqual(ids);
    expect(foxChoices('user-2', 0, 16)).not.toEqual(ids);
  });
  test('rejects ids that are not foxes', () => {
    for (const id of ['rings-blue', 'fox-zzzzzzzz', 'fox-1', null]) expect(parseFox(id)).toBeNull();
  });
});
