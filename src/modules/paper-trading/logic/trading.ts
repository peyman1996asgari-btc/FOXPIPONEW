/** Rules of a simulated position. Pure functions. */
import type { PaperTrade } from '../data/trades.repository';

/** Which level the price has reached. */
export function triggered(t: PaperTrade, price: number): 'stop_loss' | 'take_profit' | null {
  if (t.status !== 'open') return null;
  const sign = t.direction === 'buy' ? 1 : -1;
  if (t.stop_loss !== null && sign * (price - t.stop_loss) <= 0) return 'stop_loss';
  if (t.take_profit !== null && sign * (price - t.take_profit) >= 0) return 'take_profit';
  return null;
}

/** A stop must be on the losing side of the entry and a target on the winning side. */
export function levelErrors(
  direction: 'buy' | 'sell',
  entry: number,
  stop: number | null,
  target: number | null,
): ('stop' | 'target')[] {
  const sign = direction === 'buy' ? 1 : -1;
  const errors: ('stop' | 'target')[] = [];
  if (stop !== null && sign * (stop - entry) >= 0) errors.push('stop');
  if (target !== null && sign * (target - entry) <= 0) errors.push('target');
  return errors;
}
