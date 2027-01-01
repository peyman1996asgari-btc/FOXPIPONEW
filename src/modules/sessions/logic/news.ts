/** The economic calendar. Pure functions: what a release is, where it stands and what it usually means. */
import { addDays, parts, zonedToUtc } from './time';

export interface EconEvent {
  id: string;
  source: 'biquote' | 'forexfactory' | 'manual';
  at: number;
  exactTime: boolean;
  country: string;
  currency: string;
  name: string;
  /** 1 normal, 2 important, 3 very important (after any correction by the admins). */
  importance: number;
  kind: 'indicator' | 'event' | 'holiday';
  unit: string;
  multiplier: string;
  actual: number | null;
  forecast: number | null;
  previous: number | null;
  hidden: boolean;
  noteFa: string;
  noteEn: string;
}

const MIN = 60_000;

/**
 * What kind of release this is, found by its name. `polarity` says how a figure above the forecast usually reads for
 * that currency: +1 supportive, -1 negative, 0 no direction can be claimed. The first match wins.
 */
const KINDS: ReadonlyArray<{ key: string; match: RegExp; polarity: -1 | 0 | 1 }> = [
  {
    key: 'rate',
    match: /interest rate|rate decision|cash rate|funds rate|refinancing rate|bank rate/i,
    polarity: 1,
  },
  { key: 'speech', match: /speak|speech|testif|press conference|minutes|statement/i, polarity: 0 },
  { key: 'cpi', match: /\bcpi\b|consumer price|inflation|\bpce\b/i, polarity: 1 },
  { key: 'ppi', match: /\bppi\b|producer price/i, polarity: 1 },
  { key: 'claims', match: /jobless claims|unemployment claims/i, polarity: -1 },
  { key: 'unemployment', match: /unemployment/i, polarity: -1 },
  { key: 'jolts', match: /jolts|job openings/i, polarity: 1 },
  { key: 'jobs', match: /non-?farm|payroll|employment change|\badp\b/i, polarity: 1 },
  { key: 'wages', match: /earnings|wage/i, polarity: 1 },
  { key: 'gdp', match: /\bgdp\b|gross domestic/i, polarity: 1 },
  { key: 'pmi', match: /\bpmi\b|\bism\b|purchasing manager/i, polarity: 1 },
  { key: 'retail', match: /retail sales/i, polarity: 1 },
  { key: 'confidence', match: /confidence|sentiment|\bzew\b|\bifo\b/i, polarity: 1 },
  { key: 'trade', match: /trade balance|current account/i, polarity: 1 },
  { key: 'housing', match: /housing|home sales|building permits/i, polarity: 1 },
  {
    key: 'production',
    match: /durable|industrial production|manufacturing production|factory orders/i,
    polarity: 1,
  },
  { key: 'oil', match: /crude|oil inventor|natural gas storage/i, polarity: 0 },
];

export function kindOf(e: Pick<EconEvent, 'name' | 'kind'>): { key: string; polarity: -1 | 0 | 1 } {
  if (e.kind === 'holiday') return { key: 'holiday', polarity: 0 };
  return KINDS.find((k) => k.match.test(e.name)) ?? { key: 'other', polarity: 0 };
}

export type EventPhase = 'upcoming' | 'waiting' | 'released';

export const phaseOf = (e: EconEvent, now: number): EventPhase =>
  e.actual !== null ? 'released' : now < e.at ? 'upcoming' : 'waiting';

export type Surprise = 'above' | 'below' | 'inline';

export function surpriseOf(e: EconEvent): Surprise | null {
  if (e.actual === null || e.forecast === null) return null;
  return e.actual > e.forecast ? 'above' : e.actual < e.forecast ? 'below' : 'inline';
}

export type Direction = 'up' | 'down';

/**
 * The usual first reading of a surprise: what it tends to do to the currency and to the markets priced against it.
 * Null when no direction can honestly be claimed.
 */
export function usualEffect(
  e: Pick<EconEvent, 'name' | 'kind' | 'currency'>,
  surprise: 'above' | 'below',
): { currency: Direction; assets: { symbol: 'XAUUSD' | 'BTCUSD' | 'EURUSD'; dir: Direction }[] } | null {
  const { polarity } = kindOf(e);
  if (!polarity) return null;
  const currency: Direction = (surprise === 'above') === polarity > 0 ? 'up' : 'down';
  const opposite: Direction = currency === 'up' ? 'down' : 'up';
  const assets =
    e.currency === 'USD'
      ? (['XAUUSD', 'EURUSD', 'BTCUSD'] as const).map((symbol) => ({ symbol, dir: opposite }))
      : e.currency === 'EUR'
        ? [{ symbol: 'EURUSD' as const, dir: currency }]
        : [];
  return { currency, assets };
}

export interface Windows {
  beforeMinutes: number;
  resultMinutes: number;
}

/** What the clock and the top bar point at now: a release about to happen or one just published. */
export function spotlight(events: EconEvent[], now: number, w: Windows, levels = [2, 3]): EconEvent | null {
  const near = events.filter(
    (e) =>
      !e.hidden &&
      e.kind !== 'holiday' &&
      levels.includes(e.importance) &&
      (e.at >= now ? e.at - now <= w.beforeMinutes * MIN : now - e.at <= w.resultMinutes * MIN),
  );
  // The most important first, then the closest in time.
  near.sort((a, b) => b.importance - a.importance || Math.abs(a.at - now) - Math.abs(b.at - now));
  return near[0] ?? null;
}

/** The releases of one calendar day in the chosen time zone. */
export function dayRange(now: number, tz: string, offset = 0): [number, number] {
  const p = parts(now, tz);
  const a = addDays(p.y, p.mo, p.d, offset);
  const b = addDays(p.y, p.mo, p.d, offset + 1);
  return [zonedToUtc(a.y, a.mo, a.d, 0, 0, tz), zonedToUtc(b.y, b.mo, b.d, 0, 0, tz)];
}

/** Inside the personal quiet time around a very important release. */
export const nearBigNews = (events: EconEvent[], now: number, minutes: number): EconEvent | null =>
  minutes > 0
    ? (events.find((e) => !e.hidden && e.importance === 3 && Math.abs(e.at - now) <= minutes * MIN) ?? null)
    : null;

export interface NewsAlert {
  event: EconEvent;
  type: 'soon' | 'result';
  minutes: number;
  key: string;
}

/** A short, stable stand-in for a long id (the alert's dedupe key is limited). */
function hash(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

/** Alerts that are due and not yet announced: 15 minutes before a release, and once its result is out. */
export function dueNewsAlerts(
  events: EconEvent[],
  now: number,
  w: Windows,
  choice: { levels: number[]; watched: string[] },
  fired: Set<string>,
): NewsAlert[] {
  const due: NewsAlert[] = [];
  for (const event of events) {
    if (event.hidden || event.kind === 'holiday') continue;
    if (!choice.levels.includes(event.importance) && !choice.watched.includes(event.id)) continue;
    const left = event.at - now;
    const type =
      event.actual !== null && left <= 0 && -left <= w.resultMinutes * MIN
        ? 'result'
        : event.exactTime && left > 0 && left <= 15 * MIN
          ? 'soon'
          : null;
    if (!type) continue;
    const key = `news:${hash(event.id)}:${type}`;
    if (fired.has(key)) continue;
    fired.add(key);
    due.push({ event, type, minutes: Math.max(1, Math.round(left / MIN)), key });
  }
  return due;
}

export function formatValue(e: EconEvent, value: number | null): string {
  if (value === null) return '—';
  const suffix: Record<string, string> = { thousands: 'K', millions: 'M', billions: 'B', trillions: 'T' };
  const text = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format(value);
  return `${text}${suffix[e.multiplier] ?? ''}${e.unit === 'percent' ? '%' : ''}`;
}

/** A calendar file for the person's own calendar app. */
export function toIcs(events: EconEvent[]): string {
  const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const text = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, ' ');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FOXPIPO//Economic calendar//EN',
    ...events.flatMap((e) => [
      'BEGIN:VEVENT',
      `UID:${hash(e.id)}-${e.at}@foxpipo`,
      `DTSTAMP:${stamp(e.at)}`,
      `DTSTART:${stamp(e.at)}`,
      'DURATION:PT15M',
      `SUMMARY:${text(`${e.currency} ${e.name}`)}`,
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
