import { describe, expect, it } from 'vitest';
import { DEFAULTS, buildPlan } from '../logic/plan';

const form = { ...DEFAULTS, e1: '2000', sl: '1995', spr: '0' };
const keys = (f: typeof form) => buildPlan(f).warnings.map((w) => w.key);

describe('buildPlan', () => {
  it('asks for the missing inputs', () => {
    expect(buildPlan(DEFAULTS).error).toBe('e_fill');
  });
  it('sizes a 1% trade on 1000$', () => {
    const plan = buildPlan(form);
    expect(plan.legs[0]).toMatchObject({ lots: 0.02, actual: 10, tp: 2010 });
    expect(plan.day).toMatchObject({ cap: 50, remaining: 50, fits: 5 });
  });
  it('reads Persian digits and a cent account', () => {
    const plan = buildPlan({ ...form, acc: 'cent', bal: '۱۰۰۰۰۰', cs: '1' });
    expect(plan.balance).toBe(1000);
  });
  it('uses the midpoint for an empty second entry and totals the risk', () => {
    const plan = buildPlan({ ...form, e2on: true });
    expect(plan.legs[1]!.entry).toBe(1997.5);
    expect(plan.totalRisk).toBeGreaterThan(plan.legs[0]!.actual);
  });
  it('warns about high risk, the daily cap and a stop close to the spread', () => {
    expect(keys({ ...form, rp: '12' })).toEqual(expect.arrayContaining(['e_10', 'e_10w']));
    expect(keys({ ...form, du: '50' })).toContain('e_stop');
    expect(keys({ ...form, spr: '4' })).toContain('w_tight');
  });
  it('rejects a stop on the wrong side', () => {
    expect(buildPlan({ ...form, sl: '2005' }).error).toBe('e_side');
  });
});
