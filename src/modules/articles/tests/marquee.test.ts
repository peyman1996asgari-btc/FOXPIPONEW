import { describe, expect, it } from 'vitest';
import { copiesFor, wrapPosition } from '../logic/marquee';

describe('the looping article row', () => {
  it('draws enough sets to fill the view while it wraps', () => {
    expect(copiesFor(390, 1000)).toBe(3);
    expect(copiesFor(1200, 500)).toBe(5);
    expect(copiesFor(390, 0)).toBe(1);
  });

  it('keeps the position in the second set, moving by whole sets only', () => {
    expect(wrapPosition(500, 500)).toBe(500);
    expect(wrapPosition(999, 500)).toBe(999);
    expect(wrapPosition(1000, 500)).toBe(500);
    expect(wrapPosition(120, 500)).toBe(620);
    expect(wrapPosition(1730, 500)).toBe(730);
    expect(wrapPosition(42, 0)).toBe(42);
  });
});
