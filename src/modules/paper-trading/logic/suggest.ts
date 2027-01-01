/** Stop and target proposals for an open position, from the share of the account put at risk. Pure functions. */
import { CONTRACT_SIZE } from '@/shared/market/contract';
import type { PaperTrade } from '../data/trades.repository';

export const RISK_LEVELS = [0.5, 1, 2] as const;
export const REWARD_RATIOS = [1.5, 2, 3] as const;

export interface Suggestion {
  riskPct: number;
  /** USD lost when the stop is reached. */
  risk: number;
  /** USD won when the target is reached. */
  reward: number;
  stop: number;
  target: number;
}

const round = (value: number, decimals: number) => Number(value.toFixed(decimals));

/**
 * The stop sits where losing it costs `riskPct` of the balance, measured from the entry; the target is `ratio`
 * times as far on the other side. A level the price has already passed is not proposed.
 */
export function suggestLevels(
  trade: PaperTrade,
  price: number,
  balance: number,
  ratio: number,
  decimals: number,
): Suggestion[] {
  const size = CONTRACT_SIZE[trade.symbol];
  if (!size || !(balance > 0) || !(trade.volume > 0)) return [];
  const sign = trade.direction === 'buy' ? 1 : -1;
  return RISK_LEVELS.flatMap((riskPct) => {
    const risk = (balance * riskPct) / 100;
    const distance = risk / (trade.volume * size);
    const stop = round(trade.entry_price - sign * distance, decimals);
    const target = round(trade.entry_price + sign * distance * ratio, decimals);
    if (stop <= 0 || target <= 0) return [];
    if (sign * (price - stop) <= 0 || sign * (target - price) <= 0) return [];
    return [{ riskPct, risk: round(risk, 2), reward: round(risk * ratio, 2), stop, target }];
  });
}
