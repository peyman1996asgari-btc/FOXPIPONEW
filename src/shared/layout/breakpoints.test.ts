import { expect, test } from 'vitest';
import { BREAKPOINTS, sizeClassFor } from './breakpoints';
import type { SizeClass } from './breakpoints';

const cases: Array<[number, SizeClass]> = [
  [0, 'compact'],
  [390, 'compact'],
  [767, 'compact'],
  [768, 'medium'],
  [1023, 'medium'],
  [1024, 'expanded'],
  [1439, 'expanded'],
  [1440, 'large'],
  [1919, 'large'],
  [1920, 'xlarge'],
  [3840, 'xlarge'],
];

test.each(cases)('width %i is %s', (width, expected) => {
  expect(sizeClassFor(width)).toBe(expected);
});

test('breakpoints match the architecture table', () => {
  expect(BREAKPOINTS).toEqual({ compact: 0, medium: 768, expanded: 1024, large: 1440, xlarge: 1920 });
});
