import { describe, expect, it } from 'vitest';
import {
  dayRange,
  dueNewsAlerts,
  formatValue,
  kindOf,
  phaseOf,
  spotlight,
  surpriseOf,
  toIcs,
  usualEffect,
} from '../logic/news';
import type { EconEvent } from '../logic/news';
import fa from '../locales/fa.json';

const NOW = Date.parse('2026-12-30T13:00:00Z');
const MIN = 60_000;
const event = (patch: Partial<EconEvent> = {}): EconEvent => ({
  id: 'bq:1',
  source: 'biquote',
  at: NOW + 10 * MIN,
  exactTime: true,
  country: 'US',
  currency: 'USD',
  name: 'CPI m/m',
  importance: 3,
  kind: 'indicator',
  unit: 'percent',
  multiplier: '',
  actual: null,
  forecast: 0.3,
  previous: 0.2,
  hidden: false,
  noteFa: '',
  noteEn: '',
  ...patch,
});
const windows = { beforeMinutes: 60, resultMinutes: 60 };
const choice = { levels: [3], watched: [] as string[] };

describe('economic news', () => {
  it('recognises the release by its name and has a text for every kind', () => {
    const names: [string, string][] = [
      ['Fed Interest Rate Decision', 'rate'],
      ['FOMC Minutes', 'speech'],
      ['Core CPI y/y', 'cpi'],
      ['Initial Jobless Claims', 'claims'],
      ['Unemployment Rate', 'unemployment'],
      ['Nonfarm Payrolls', 'jobs'],
      ['ISM Manufacturing PMI', 'pmi'],
      ['Something Else', 'other'],
    ];
    for (const [name, key] of names) expect(kindOf(event({ name })).key).toBe(key);
    expect(kindOf(event({ kind: 'holiday' })).key).toBe('holiday');
    for (const [name] of names) expect(fa.news.kb).toHaveProperty(kindOf(event({ name })).key);
  });

  it('reads a surprise and only claims a direction when there is one', () => {
    expect(surpriseOf(event({ actual: 0.5 }))).toBe('above');
    expect(surpriseOf(event({ actual: 0.3 }))).toBe('inline');
    expect(surpriseOf(event())).toBeNull();
    expect(usualEffect(event(), 'above')).toEqual({
      currency: 'up',
      assets: [
        { symbol: 'XAUUSD', dir: 'down' },
        { symbol: 'EURUSD', dir: 'down' },
        { symbol: 'BTCUSD', dir: 'down' },
      ],
    });
    expect(usualEffect(event({ name: 'Unemployment Rate' }), 'above')?.currency).toBe('down');
    expect(usualEffect(event({ name: 'Crude Oil Inventories' }), 'above')).toBeNull();
  });

  it('knows where a release stands', () => {
    expect(phaseOf(event(), NOW)).toBe('upcoming');
    expect(phaseOf(event({ at: NOW - MIN }), NOW)).toBe('waiting');
    expect(phaseOf(event({ at: NOW - MIN, actual: 1 }), NOW)).toBe('released');
  });

  it('shows the icon only around the release, not for ever', () => {
    expect(spotlight([event()], NOW, windows)?.id).toBe('bq:1');
    expect(spotlight([event({ at: NOW - 59 * MIN })], NOW, windows)).not.toBeNull();
    expect(spotlight([event({ at: NOW - 61 * MIN })], NOW, windows)).toBeNull();
    expect(spotlight([event({ at: NOW + 61 * MIN })], NOW, windows)).toBeNull();
    expect(spotlight([event({ hidden: true })], NOW, windows)).toBeNull();
  });

  it('announces a release once before it and once with its result', () => {
    const fired = new Set<string>();
    expect(dueNewsAlerts([event()], NOW, windows, choice, fired).map((a) => a.type)).toEqual(['soon']);
    expect(dueNewsAlerts([event()], NOW, windows, choice, fired)).toEqual([]);
    const out = event({ at: NOW - MIN, actual: 0.4 });
    const [result] = dueNewsAlerts([out], NOW, windows, choice, fired);
    expect(result?.type).toBe('result');
    // The bus accepts only short plain keys.
    expect(`sessions:news.notify.${result!.type}`).toMatch(/^[a-z0-9_.:-]{3,100}$/);
    expect(result!.key.length).toBeLessThanOrEqual(100);
  });

  it('follows the chosen levels and the watch list', () => {
    const minor = event({ importance: 1 });
    expect(dueNewsAlerts([minor], NOW, windows, choice, new Set())).toEqual([]);
    expect(dueNewsAlerts([minor], NOW, windows, { levels: [3], watched: ['bq:1'] }, new Set())).toHaveLength(
      1,
    );
  });

  it('formats figures, days and the calendar file', () => {
    expect(formatValue(event(), 0.3)).toBe('0.3%');
    expect(formatValue(event({ unit: '', multiplier: 'thousands' }), 180)).toBe('180K');
    expect(formatValue(event(), null)).toBe('—');
    const [from, to] = dayRange(NOW, 'Asia/Tehran');
    expect(new Date(from).toISOString()).toBe('2026-12-29T20:30:00.000Z');
    expect(to - from).toBe(24 * 60 * MIN);
    const ics = toIcs([event({ name: 'A, B; C' })]);
    expect(ics).toContain('SUMMARY:USD A\\, B\\; C');
    expect(ics).toContain('DTSTART:20261230T131000Z');
  });
});
