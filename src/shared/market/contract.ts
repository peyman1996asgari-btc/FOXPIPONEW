/** Units in one lot, for the symbols the app quotes. Shared by the journal and paper trading. */
export const CONTRACT_SIZE: Record<string, number> = { XAUUSD: 100, EURUSD: 100_000, BTCUSD: 1, ETHUSD: 1 };

export interface Position {
  symbol: string | null;
  direction: 'buy' | 'sell' | null;
  volume: number | null;
  entry_price: number | null;
}

/** Result in USD at `exit`, before costs; null when the position or the contract size is unknown. */
export function positionResult(p: Position, exit: number | null): number | null {
  const size = CONTRACT_SIZE[p.symbol ?? ''];
  if (!size || !p.direction || !p.volume || !p.entry_price || !exit) return null;
  const move = p.direction === 'buy' ? exit - p.entry_price : p.entry_price - exit;
  return Math.round(move * p.volume * size * 100) / 100;
}
