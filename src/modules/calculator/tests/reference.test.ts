import { describe, expect, it } from 'vitest';
import { calcTrade } from '../logic/calc';
import type { TradeInput } from '../logic/calc';

// The reference cases of 0.17.4.3 (js/tests/tests.js), so the port gives the same figures.
const base: TradeInput = {
  dir: 'buy',
  entry: 2000,
  sl: 1990,
  spread: 0,
  contract: 100,
  comm: 0,
  riskUSD: 10,
  step: 0.01,
  min: 0.01,
  max: 100,
  rr: 2,
  lev: 500,
};
const run = (patch: Partial<TradeInput>) => {
  const r = calcTrade({ ...base, ...patch });
  if ('error' in r) throw new Error(r.error);
  return r;
};

describe('0.17 reference figures', () => {
  it('sizes and targets buys and sells', () => {
    expect(run({})).toMatchObject({ lots: 0.01, tp: 2020, margin: 4, profit: 20, blocked: null });
    expect(run({ dir: 'sell', sl: 2010 })).toMatchObject({ lots: 0.01, tp: 1980 });
    expect(run({ sl: 1999 }).lots).toBe(0.1);
    expect(run({ spread: 0.5, riskUSD: 105 })).toMatchObject({ lots: 0.1, dist: 10.5 });
    expect(run({ sl: 1980, riskUSD: 200 }).lots).toBe(0.1);
  });

  it('refuses a stop on the wrong side and a risk below the minimum volume', () => {
    expect(calcTrade({ ...base, sl: 2010 })).toEqual({ error: 'e_side' });
    expect(run({ comm: 7 })).toMatchObject({ lots: 0.01, blocked: 'e_min' });
  });
});
