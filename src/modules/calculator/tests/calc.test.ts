import { expect, it } from 'vitest';
import { calcTrade } from '../logic/calc';

const base = {
  entry: 2000,
  sl: 1990,
  spread: 0.5,
  contract: 100,
  comm: 7,
  riskUSD: 100,
  step: 0.01,
  min: 0.01,
  max: 100,
  rr: 2,
  lev: 100,
};

it('sizes a buy trade', () => {
  const r = calcTrade({ ...base, dir: 'buy' });
  expect(r).toMatchObject({ lots: 0.09, dist: 10.5, fill: 2000.5, tp: 2021.5, blocked: null });
});

it('rejects a stop on the wrong side', () => {
  expect(calcTrade({ ...base, dir: 'buy', sl: 2010 })).toEqual({ error: 'e_side' });
});
