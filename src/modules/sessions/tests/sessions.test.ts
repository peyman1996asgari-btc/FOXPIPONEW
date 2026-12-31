import { describe, expect, it } from 'vitest';
import { dueAlerts, getSnapshot, newYorkPhase } from '../logic/sessions';
import { clockLabel, duration, gmtLabel } from '../logic/time';
import fa from '../locales/fa.json';
import en from '../locales/en.json';

const at = (iso: string) => Date.parse(iso);
const snap = (iso: string) => getSnapshot(at(iso), 'Asia/Tehran');

describe('sessions', () => {
  it('knows what is open in winter', () => {
    expect(snap('2026-12-07T10:00:00Z').active).toEqual(['frankfurt', 'london']);
    const overlap = snap('2026-12-07T16:30:00Z');
    expect(overlap.active).toEqual(['london', 'newyork']);
    expect(overlap.overlap?.londonNewYork).toBe(true);
    expect(overlap.liquidity).toBe(5);
  });

  it('follows daylight saving', () => {
    expect(snap('2026-07-07T07:30:00Z').active).toContain('london');
    expect(snap('2026-12-07T07:30:00Z').active).not.toContain('london');
  });

  it('is closed on the weekend and opens with Sydney', () => {
    const s = snap('2026-12-12T12:00:00Z');
    expect(s.active).toEqual([]);
    expect(s.next).toMatchObject({ id: 'sydney', type: 'open' });
  });

  it('formats the display time zone', () => {
    const now = at('2026-12-07T05:24:27Z');
    expect(gmtLabel('Asia/Tehran', now)).toBe('GMT+3:30');
    expect(clockLabel(now, 'Asia/Tehran', true)).toBe('08:54:27');
    expect(duration(95 * 60_000 + 33_000)).toBe('01:35:33');
  });

  it('applies the personal rule', () => {
    const rules = { enabled: true, allowed: ['london' as const], firstMinutes: 15, lastMinutes: 0 };
    const rule = (iso: string) => getSnapshot(at(iso), 'UTC', rules).rule;
    expect(rule('2026-12-07T08:10:00Z')).toBe('early');
    expect(rule('2026-12-07T08:20:00Z')).toBe('ok');
    expect(rule('2026-12-07T20:00:00Z')).toBe('session');
    expect(rule('2026-12-12T12:00:00Z')).toBe('closed');
  });

  it('warns around the New York open', () => {
    expect(newYorkPhase(snap('2026-12-07T12:50:00Z'))).toBe('before');
    expect(newYorkPhase(snap('2026-12-07T13:30:00Z'))).toBe('open');
    expect(newYorkPhase(snap('2026-12-07T15:00:00Z'))).toBeNull();
  });

  it('announces each event once per lead time', () => {
    const fired = new Set<string>();
    const due = (iso: string) =>
      dueAlerts(snap(iso), fired)
        .filter((a) => a.id === 'frankfurt')
        .map((a) => a.minutes);
    expect(due('2026-12-07T06:40:00Z')).toEqual([]);
    expect(due('2026-12-07T06:46:00Z')).toEqual([15]);
    expect(due('2026-12-07T06:50:00Z')).toEqual([]);
    expect(due('2026-12-07T06:56:00Z')).toEqual([5]);
  });

  it('has the same texts in both languages', () => {
    const keys = (o: object): string[] =>
      Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v).map((x) => `${k}.${x}`) : [k]));
    expect(keys(fa)).toEqual(keys(en));
  });
});

describe('closed market', () => {
  it('says the forex market is closed on the weekend and when it reopens', () => {
    const s = snap('2026-12-12T12:00:00Z');
    expect(s.marketClosed).toBe(true);
    expect(s.reopensAt).toBeGreaterThan(at('2026-12-13T00:00:00Z'));
    expect(snap('2026-12-07T10:00:00Z').marketClosed).toBe(false);
  });

  it('keeps the market closed on Christmas', () => {
    const s = snap('2026-12-25T12:00:00Z');
    expect(s.active).toEqual([]);
    expect(s.marketClosed).toBe(true);
  });
});
