// The rules around calcTrade, ported from v0.17.4.3 js/logic/run.js: second entry, daily cap and safety warnings.
import Decimal from 'decimal.js';
import { parseNumber } from '@/shared/format/number';
import { CONTRACT_SIZE } from '@/shared/market/contract';
import { calcTrade } from './calc';

export const DEFAULTS = {
  sym: 'XAUUSD',
  acc: 'std' as 'std' | 'cent',
  bal: '1000',
  cs: '100',
  lev: '500',
  vmin: '0.01',
  vmax: '100',
  vstep: '0.01',
  comm: '0',
  dir: 'buy' as 'buy' | 'sell',
  spr: '0.3',
  e1: '',
  sl: '',
  rp: '1',
  rr: '2',
  sim: false,
  e2on: false,
  e2: '',
  rp2: '1',
  rr2: '2',
  dp: '5',
  du: '0',
};
export type Form = typeof DEFAULTS;

/** A usual spread of each symbol, in its own price units. */
export const SPREADS: Record<string, string> = {
  XAUUSD: '0.3',
  EURUSD: '0.0001',
  BTCUSD: '20',
  ETHUSD: '1.5',
};

/** What changes when another symbol is chosen: its contract size, and the spread unless the person typed one. */
export function symbolFields(symbol: string, form: Form): Pick<Form, 'sym' | 'cs' | 'spr'> {
  const units = CONTRACT_SIZE[symbol] ?? 100;
  const typed = !Object.values(SPREADS).includes(form.spr);
  return {
    sym: symbol,
    cs: String(form.acc === 'cent' ? new Decimal(units).div(100).toNumber() : units),
    spr: typed ? form.spr : (SPREADS[symbol] ?? form.spr),
  };
}
export type Leg = Extract<ReturnType<typeof calcTrade>, { lots: number }> & {
  entry: number;
  riskPct: number;
};

export interface Warning {
  tone: 'danger' | 'warning';
  key: string;
  values?: Record<string, string>;
}

export interface Plan {
  error: 'e_fill' | 'e_side' | null;
  legs: Leg[];
  sl: number;
  /** USD. */
  balance: number;
  totalRisk: number;
  totalPct: number;
  day: { cap: number; used: number; remaining: number; fits: number } | null;
  warnings: Warning[];
}

const fix = (n: number, d = 2) => new Decimal(n).toFixed(d);

export function buildPlan(form: Form): Plan {
  const n = (s: string) => parseNumber(s) ?? NaN;
  const raw = n(form.bal);
  const balance = form.acc === 'cent' ? new Decimal(raw || 0).div(100).toNumber() : raw;
  const sl = n(form.sl);
  const empty = { legs: [], sl, balance, totalRisk: 0, totalPct: 0, day: null, warnings: [] as Warning[] };
  const base = {
    dir: form.dir,
    spread: n(form.spr) || 0,
    comm: n(form.comm) || 0,
    contract: n(form.cs),
    min: n(form.vmin),
    max: n(form.vmax),
    step: n(form.vstep),
    lev: n(form.lev) || 1,
    sl,
  };
  const e1 = n(form.e1);
  const rp = n(form.rp);
  const required = [balance, base.contract, base.min, base.max, base.step, sl, e1, rp, n(form.rr)];
  if (required.some((x) => !Number.isFinite(x) || x <= 0)) return { ...empty, error: 'e_fill' };

  const warnings: Warning[] = [];
  const warn = (tone: Warning['tone'], key: string, values?: Record<string, string>) =>
    warnings.push({ tone, key, values });
  if (rp > 10 && !form.sim) warn('danger', 'e_10');
  if (rp >= 10) warn('warning', 'e_10w');

  const trade = (entry: number, riskPct: number, rr: number) =>
    calcTrade({ ...base, entry, riskUSD: new Decimal(balance).times(riskPct).div(100).toNumber(), rr });
  const first = trade(e1, rp, n(form.rr));
  if ('error' in first) return { ...empty, warnings, error: 'e_side' };
  const legs: Leg[] = [{ ...first, entry: e1, riskPct: rp }];

  if (form.e2on) {
    const typed = n(form.e2);
    const e2 = Number.isFinite(typed) ? typed : (e1 + sl) / 2;
    const rp2 = n(form.rp2);
    const rr2 = n(form.rr2);
    if (!(rp2 > 0) || !(rr2 > 0)) warn('warning', 'e_2');
    else {
      const second = trade(e2, rp2, rr2);
      if ('error' in second) warn('danger', 'e_side');
      else legs.push({ ...second, entry: e2, riskPct: rp2 });
    }
  }

  const totalRisk = legs.reduce((sum, l) => sum.plus(l.actual), new Decimal(0)).toNumber();
  const totalPct = (totalRisk / balance) * 100;
  if (legs.length > 1 && totalPct > 10 && !form.sim) warn('danger', 'e_tot');

  let day: Plan['day'] = null;
  const dp = n(form.dp);
  const used = n(form.du) || 0;
  if (dp > 0) {
    const cap = new Decimal(balance).times(dp).div(100).toNumber();
    const remaining = new Decimal(cap).minus(used).toNumber();
    day = {
      cap,
      used,
      remaining,
      fits: first.actual > 0 ? Math.floor(Math.max(remaining, 0) / first.actual) : 0,
    };
    if (remaining <= 0) warn('danger', 'e_stop');
    else if (used + totalRisk > cap + 1e-9)
      warn('danger', 'w_day', { a: fix(totalRisk), b: fix(Math.max(remaining, 0)) });
  }

  const allowed = (balance * rp) / 100;
  if (first.actual > allowed * 1.0000001)
    warn('danger', 'w_big', {
      lots: fix(first.lots),
      loss: fix(first.actual),
      pct: fix((first.actual / balance) * 100),
      ra: fix(allowed),
    });
  if (base.spread > 0 && first.dist < 3 * base.spread) warn('warning', 'w_tight', { d: fix(first.dist) });
  if (rp > 3 && rp < 10) warn('warning', 'w_hi', { rp: fix(rp) });
  if (legs.some((l) => l.margin > balance)) warn('danger', 'e_mg');
  if (legs.some((l) => l.blocked)) warn('danger', 'e_min');

  return { error: null, legs, sl, balance, totalRisk, totalPct, day, warnings };
}
