import { describe, expect, it } from 'vitest';
import { NO_TRADE, entrySchema } from '../data/journal.schemas';
import { parseLegacy } from '../logic/legacy';
import { csvCell, grossResult, netResult, tradeStats } from '../logic/trade';

const entry = (pnl: number | null, day: number, plan: boolean | null = null) =>
  entrySchema.parse({
    id: String(day),
    title: 't',
    body: '',
    created_at: `2026-12-0${day}T10:00:00Z`,
    updated_at: `2026-12-0${day}T10:00:00Z`,
    pnl,
    followed_plan: plan,
  });

describe('trade arithmetic', () => {
  it('computes gold and sell results and the costs', () => {
    const gold = {
      symbol: 'XAUUSD',
      direction: 'buy' as const,
      volume: 0.1,
      entry_price: 2000,
      exit_price: 2010,
    };
    expect(grossResult(gold)).toBe(100);
    expect(grossResult({ ...gold, direction: 'sell' })).toBe(-100);
    expect(grossResult({ ...gold, symbol: 'UNKNOWN' })).toBeNull();
    expect(netResult(100, 7, -2)).toBe(91);
  });

  it('keeps missing columns as null, not zero', () => {
    expect(entry(null, 1)).toMatchObject(NO_TRADE);
  });

  it('summarises trades in time order', () => {
    const s = tradeStats([entry(-50, 3, false), entry(100, 1, true), entry(null, 2), entry(-30, 4)]);
    expect(s).toMatchObject({ trades: 3, wins: 1, losses: 2, net: 20, maxDrawdown: 80, onPlan: 50 });
    expect(s.equity).toEqual([100, 50, 20]);
    expect(s.profitFactor).toBeCloseTo(1.25);
  });
});

describe('export and import', () => {
  it('disarms spreadsheet formulas but keeps negative numbers', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(csvCell('@cmd')).toBe("'@cmd");
    expect(csvCell(-12.5)).toBe('-12.5');
  });

  it('reads the old journal and rejects other files', () => {
    const [item] = parseLegacy(
      JSON.stringify([
        { date: '2025-05-01', sym: 'xauusd', dir: 'buy', vol: '0.1', entry: '2000', pl: -5, note: 'n' },
      ]),
    )!;
    expect(item).toMatchObject({ title: 'XAUUSD buy 2025-05-01', body: 'n' });
    expect(item?.trade).toMatchObject({ symbol: 'XAUUSD', volume: 0.1, pnl: -5, stop_loss: null });
    expect(parseLegacy('{"a":1}')).toBeNull();
    expect(parseLegacy('nope')).toBeNull();
  });
});
