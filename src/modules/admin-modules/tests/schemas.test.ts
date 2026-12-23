import { describe, expect, test } from 'vitest';
import { changeSchema, needsConfirmation, toMessage } from '../data/modules.schemas';

const ok = { status: 'enabled', messageFa: '', messageEn: '', eta: null } as const;

describe('change form', () => {
  test('accepts the limit and rejects one more character', () => {
    expect(changeSchema.safeParse({ ...ok, messageFa: 'x'.repeat(280) }).success).toBe(true);
    expect(changeSchema.safeParse({ ...ok, messageEn: 'x'.repeat(281) }).success).toBe(false);
  });
  test('unknown statuses and broken dates are rejected', () => {
    expect(changeSchema.safeParse({ ...ok, status: 'maybe' }).success).toBe(false);
    expect(changeSchema.safeParse({ ...ok, eta: 'tomorrow' }).success).toBe(false);
  });
});

test('only disabled and updating need a confirmation', () => {
  expect(needsConfirmation('enabled')).toBe(false);
  expect(needsConfirmation('disabled')).toBe(true);
  expect(needsConfirmation('updating')).toBe(true);
});

test('an empty message in both languages is stored as null', () => {
  expect(toMessage({ messageFa: '', messageEn: '' })).toBeNull();
  expect(toMessage({ messageFa: 'الف', messageEn: '' })).toEqual({ fa: 'الف', en: '' });
});
