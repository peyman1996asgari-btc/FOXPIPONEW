/** Figures of the open-trades board. Pure functions. */
import { positionResult } from '@/shared/market/contract';
import type { PaperTrade } from '../data/trades.repository';

/** The floating result of the positions that have a price, and how many are still waiting for one. */
export function floatingTotal(
  trades: PaperTrade[],
  priceOf: (symbol: PaperTrade['symbol']) => number | null,
): { total: number | null; unpriced: number } {
  let cents = 0;
  let priced = 0;
  for (const trade of trades) {
    const result = positionResult(trade, priceOf(trade.symbol));
    if (result === null) continue;
    cents += Math.round(result * 100);
    priced++;
  }
  return { total: priced ? cents / 100 : null, unpriced: trades.length - priced };
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Where the price and the entry sit on the line from the stop (0) to the target (1). Needs both levels. */
export function levelPosition(
  trade: PaperTrade,
  price: number | null,
): { price: number; entry: number } | null {
  const { stop_loss: stop, take_profit: target, entry_price: entry } = trade;
  if (price === null || stop === null || target === null || stop === target) return null;
  const at = (value: number) => clamp((value - stop) / (target - stop));
  return { price: at(price), entry: at(entry) };
}

/** How long ago a position was opened, in its largest two units. */
export function age(openedAt: string, now: number): { days: number; hours: number; minutes: number } {
  const total = Math.max(0, Math.floor((now - Date.parse(openedAt)) / 60_000)) || 0;
  return { days: Math.floor(total / 1440), hours: Math.floor(total / 60) % 24, minutes: total % 60 };
}
