import { describe, expect, it } from 'vitest';
import { age, floatingTotal, levelPosition } from '../logic/board';
import type { PaperTrade } from '../data/trades.repository';

const trade = (more: Partial<PaperTrade>): PaperTrade => ({
  id: 't',
  symbol: 'XAUUSD',
  direction: 'buy',
  volume: 0.1,
  entry_price: 4000,
  stop_loss: 3900,
  take_profit: 4200,
  status: 'open',
  exit_price: null,
  pnl: null,
  close_reason: null,
  opened_at: '2026-12-01T10:00:00Z',
  closed_at: null,
  ...more,
});

describe('open trades board', () => {
  it('adds the floating results and counts the positions without a price', () => {
    const trades = [trade({}), trade({ direction: 'sell' }), trade({ symbol: 'BTCUSD' })];
    expect(floatingTotal(trades.slice(0, 1), () => 4010)).toEqual({ total: 100, unpriced: 0 });
    expect(floatingTotal(trades, (s) => (s === 'XAUUSD' ? 4010 : null))).toEqual({ total: 0, unpriced: 1 });
    expect(floatingTotal(trades, () => null)).toEqual({ total: null, unpriced: 3 });
  });

  it('places the price between the stop and the target for both directions', () => {
    expect(levelPosition(trade({}), 4050)).toEqual({ price: 0.5, entry: 1 / 3 });
    const sell = trade({ direction: 'sell', stop_loss: 4100, take_profit: 3900 });
    expect(levelPosition(sell, 3950)).toEqual({ price: 0.75, entry: 0.5 });
    expect(levelPosition(trade({}), 5000)?.price).toBe(1);
    expect(levelPosition(trade({ stop_loss: null }), 4050)).toBeNull();
  });

  it('breaks an age into days, hours and minutes', () => {
    const start = Date.parse('2026-12-01T10:00:00Z');
    expect(age('2026-12-01T10:00:00Z', start + 90_000_000)).toEqual({ days: 1, hours: 1, minutes: 0 });
    expect(age('2026-12-01T10:00:00Z', start - 5000)).toEqual({ days: 0, hours: 0, minutes: 0 });
  });
});
