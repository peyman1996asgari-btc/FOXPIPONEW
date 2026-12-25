import { describe, expect, it } from 'vitest';
import { positionResult } from '@/shared/market/contract';
import { tradeSchema } from '../data/trades.repository';
import { levelErrors, triggered } from '../logic/trading';

const trade = (direction: 'buy' | 'sell', stop: number | null, target: number | null) =>
  tradeSchema.parse({
    id: 'x',
    symbol: 'XAUUSD',
    direction,
    volume: '0.1',
    entry_price: '2000',
    stop_loss: stop,
    take_profit: target,
    status: 'open',
    exit_price: null,
    pnl: null,
    opened_at: '2026-12-01T00:00:00Z',
  });

describe('simulated positions', () => {
  it('closes a buy and a sell on the correct side', () => {
    const buy = trade('buy', 1990, 2020);
    expect([triggered(buy, 2000), triggered(buy, 1990), triggered(buy, 2025)]).toEqual([
      null,
      'stop_loss',
      'take_profit',
    ]);
    const sell = trade('sell', 2010, 1980);
    expect([triggered(sell, 2000), triggered(sell, 2010), triggered(sell, 1979)]).toEqual([
      null,
      'stop_loss',
      'take_profit',
    ]);
  });

  it('keeps missing levels missing', () => {
    expect(triggered(trade('buy', null, null), 1)).toBeNull();
  });

  it('refuses levels on the wrong side', () => {
    expect(levelErrors('buy', 2000, 2001, 1999)).toEqual(['stop', 'target']);
    expect(levelErrors('sell', 2000, 2010, 1990)).toEqual([]);
  });

  it('computes the floating result', () => {
    expect(positionResult(trade('sell', null, null), 1995)).toBe(50);
  });
});
