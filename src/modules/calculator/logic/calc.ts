// Ported from v0.17.4.3 js/logic/calc-core.js. Same rules, computed with decimal arithmetic (rule R9).
import Decimal from 'decimal.js';

export interface TradeInput {
  dir: 'buy' | 'sell';
  entry: number;
  sl: number;
  spread: number;
  contract: number;
  comm: number;
  riskUSD: number;
  step: number;
  min: number;
  max: number;
  rr: number;
  lev: number;
}

export function calcTrade(p: TradeInput) {
  const buy = p.dir === 'buy';
  const entry = new Decimal(p.entry);
  const fill = buy ? entry.plus(p.spread) : entry;
  const dist = buy ? fill.minus(p.sl) : new Decimal(p.sl).plus(p.spread).minus(entry);
  if (!dist.gt(0)) return { error: 'e_side' as const };
  const perLot = dist.times(p.contract).plus(p.comm);
  let lots = new Decimal(p.riskUSD).div(perLot).div(p.step).floor().times(p.step);
  let blocked: 'e_min' | null = null;
  if (lots.lt(p.min)) {
    lots = new Decimal(p.min);
    if (lots.times(perLot).gt(new Decimal(p.riskUSD).times('1.0000001'))) blocked = 'e_min';
  }
  if (lots.gt(p.max)) lots = new Decimal(p.max);
  const tp = buy ? fill.plus(dist.times(p.rr)) : entry.minus(dist.times(p.rr)).minus(p.spread);
  return {
    lots: lots.toNumber(),
    dist: dist.toNumber(),
    fill: fill.toNumber(),
    actual: lots.times(perLot).toNumber(),
    tp: tp.toNumber(),
    blocked,
    margin: lots.times(p.contract).times(entry).div(p.lev).toNumber(),
    profit: lots.times(dist).times(p.rr).times(p.contract).minus(lots.times(p.comm)).toNumber(),
  };
}
