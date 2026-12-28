import { describe, expect, it } from 'vitest';
import { buildFeed, buildHomeFeed } from '../logic/feed';

const list = Array.from({ length: 16 }, (_, i) => ({
  id: String(i),
  created_at: `2026-12-${String(i + 1).padStart(2, '0')}`,
}));

it('puts the newest first and large, then the newest, then the most liked of the older ones', () => {
  const likes = new Map([
    ['0', 9],
    ['1', 12],
    ['15', 1],
  ]);
  const { featured, small, older } = buildFeed(list, likes);
  expect(featured?.id).toBe('15');
  expect(small.map((a) => a.id)).toEqual(['14', '13', '12', '11', '10', '9', '1', '0']);
  expect(older.map((a) => a.id)).toEqual(['8', '7', '6', '5', '4', '3', '2']);
});

it('works with nothing', () => {
  expect(buildFeed([], new Map())).toEqual({ featured: null, small: [], older: [] });
});

describe('home feed', () => {
  const many = Array.from({ length: 15 }, (_, i) => ({
    id: `a${i}`,
    created_at: `2026-12-${String(i + 1).padStart(2, '0')}T00:00:00Z`,
  }));

  it('keeps the newest large and at most ten others, the liked ones first', () => {
    const { featured, rail } = buildHomeFeed(
      many,
      new Map([
        ['a0', 5],
        ['a2', 9],
        ['a14', 99],
      ]),
    );
    expect(featured?.id).toBe('a14');
    expect(rail).toHaveLength(10);
    expect(rail.slice(0, 4).map((a) => a.id)).toEqual(['a2', 'a0', 'a13', 'a12']);
  });
});
