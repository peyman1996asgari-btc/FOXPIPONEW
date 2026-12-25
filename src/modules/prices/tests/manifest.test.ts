import { expect, it } from 'vitest';
import { parseGold } from '@/shared/market/quotes';
import manifest from '../manifest';

it('has a valid identity', () => {
  expect(manifest.id).toBe('prices');
  expect(manifest.contract).toBe(1);
});

it('marks an old gold price as stale and rejects a broken one', () => {
  const now = Date.parse('2026-12-07T10:00:00Z');
  const data = { spot_usd_oz: 2000, updated_at: '2026-12-07T09:00:00Z' };
  expect(parseGold(data, now).stale).toBe(true);
  expect(() => parseGold({ spot_usd_oz: -1 }, now)).toThrow();
});
