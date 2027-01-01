import { expect, it } from 'vitest';
import type { PaperTrade } from '../data/trades.repository';
import { suggestLevels } from '../logic/suggest';

const trade = (direction: 'buy' | 'sell'): PaperTrade => ({
  id: '1',
  symbol: 'XAUUSD',
  direction,
  volume: 0.1,
  entry_price: 2000,
  stop_loss: null,
  take_profit: null,
  status: 'open',
  exit_price: null,
  pnl: null,
  close_reason: null,
  opened_at: '2026-01-01T00:00:00Z',
  closed_at: null,
});

it('places the stop where the chosen share of the balance is lost', () => {
  // 0.1 lot of gold is 10 USD per 1.00 of price: 1% of 1000 USD is a distance of 1.00.
  const [, one] = suggestLevels(trade('buy'), 2000, 1000, 2, 2);
  expect(one).toMatchObject({ riskPct: 1, risk: 10, reward: 20, stop: 1999, target: 2002 });
});

it('mirrors the levels for a sale', () => {
  const [, one] = suggestLevels(trade('sell'), 2000, 1000, 3, 2);
  expect(one).toMatchObject({ stop: 2001, target: 1997 });
});

it('does not propose a level the price has already passed', () => {
  expect(suggestLevels(trade('buy'), 1998.5, 1000, 2, 2).map((s) => s.riskPct)).toEqual([2]);
});
