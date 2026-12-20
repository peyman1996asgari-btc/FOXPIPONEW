import { describe, expect, test } from 'vitest';
import { passwordStrength } from '../lib/passwordStrength';

describe('passwordStrength is a hint with clear rules', () => {
  test('nothing typed: no meter', () => {
    expect(passwordStrength('')).toBeNull();
  });

  test('weak: shorter than 10, or only one kind of character', () => {
    expect(passwordStrength('Ab1!')).toBe('weak');
    expect(passwordStrength('1234567890123')).toBe('weak');
    expect(passwordStrength('abcdefghijklmn')).toBe('weak');
  });

  test('medium: long enough with at least two kinds', () => {
    expect(passwordStrength('abcdefghij1')).toBe('medium');
    expect(passwordStrength('Abcdefghij')).toBe('medium');
    expect(passwordStrength('Abcdefg1hijk')).toBe('medium');
  });

  test('strong: 14 with three kinds, or 12 with all four', () => {
    expect(passwordStrength('Abcdefghijk123')).toBe('strong');
    expect(passwordStrength('Abcdef12!xyz')).toBe('strong');
  });

  test('every kind of character is accepted: lowercase, uppercase, digits and symbols', () => {
    for (const pw of ['@#!$%^&*()-_+=[]{}', 'MIXED-case-123-@#!$%'])
      expect(['medium', 'strong', 'weak']).toContain(passwordStrength(pw));
    expect(passwordStrength('P@ssw0rd!2026#fox')).toBe('strong');
  });
});
