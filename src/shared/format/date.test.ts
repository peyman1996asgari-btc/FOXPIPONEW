import { expect, test } from 'vitest';
import { formatDateTime } from './date';

test('Latin digits and Gregorian calendar in both languages', () => {
  for (const locale of ['fa', 'en'] as const) {
    const text = formatDateTime('2026-12-20T10:30:00Z', locale, 'UTC');
    expect(text).toMatch(/2026/);
    expect(text).not.toMatch(/[۰-۹٠-٩]/);
  }
});

test('an invalid date gives null', () => {
  expect(formatDateTime('not a date', 'en')).toBeNull();
});
