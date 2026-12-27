import { describe, expect, test } from 'vitest';
import { EMPTY_PROFILE, passwordFormSchema, profileFormSchema, toProfile } from '../data/account.schemas';
import { PRESETS, PRESET_IDS, presetById, randomPreset } from '../lib/presets';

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

describe('presets', () => {
  test('twelve unique ids that satisfy the database pattern', () => {
    expect(PRESETS).toHaveLength(12);
    expect(new Set(PRESET_IDS).size).toBe(12);
    for (const id of PRESET_IDS) expect(id).toMatch(/^[a-z0-9-]{1,32}$/);
  });
  test('random never returns the excluded preset and covers the range', () => {
    for (let i = 0; i < 50; i++) expect(randomPreset('rings-blue').id).not.toBe('rings-blue');
    expect(randomPreset(null, () => 0).id).toBe(PRESETS[0]!.id);
    expect(randomPreset(null, () => 0.9999).id).toBe(PRESETS.at(-1)!.id);
    expect(presetById('nope')).toBeNull();
  });
});
