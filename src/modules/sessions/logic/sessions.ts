/** Which markets are open at an instant. Pure: ported from the 0.17 session engine. */
import { addDays, parts, zonedToUtc } from './time';

export const SESSION_IDS = ['sydney', 'tokyo', 'frankfurt', 'london', 'newyork'] as const;
export type SessionId = (typeof SESSION_IDS)[number];

interface Definition {
  id: SessionId;
  tz: string;
  /** Local opening and closing hour on weekdays. */
  from: number;
  to: number;
  liquidity: number;
}

const DEFINITIONS: Definition[] = [
  { id: 'sydney', tz: 'Australia/Sydney', from: 8, to: 17, liquidity: 1 },
  { id: 'tokyo', tz: 'Asia/Tokyo', from: 9, to: 18, liquidity: 2 },
  { id: 'frankfurt', tz: 'Europe/Berlin', from: 8, to: 17, liquidity: 3 },
  { id: 'london', tz: 'Europe/London', from: 8, to: 17, liquidity: 4 },
  { id: 'newyork', tz: 'America/New_York', from: 8, to: 17, liquidity: 4 },
];

export interface Rules {
  enabled: boolean;
  allowed: SessionId[];
  firstMinutes: number;
  lastMinutes: number;
}

export interface SessionState {
  id: SessionId;
  open: boolean;
  /** The current instance when open, otherwise the next one. */
  start: number;
  end: number;
  msLeft: number;
  /** Parts of the displayed day, as percentages of it. */
  bars: { from: number; size: number }[];
}

export type RuleCode = 'off' | 'ok' | 'closed' | 'session' | 'early' | 'late';

export interface Snapshot {
  now: number;
  sessions: SessionState[];
  active: SessionId[];
  overlap: { ids: SessionId[]; msLeft: number; londonNewYork: boolean } | null;
  next: { id: SessionId; type: 'open' | 'close'; msLeft: number } | null;
  /** 0 (closed) to 5. */
  liquidity: number;
  /** No session is open and the next one is hours away: the weekend or a holiday. */
  marketClosed: boolean;
  /** When the next session opens. */
  reopensAt: number;
  /** Where "now" falls on the displayed day, percent. */
  nowAt: number;
  rule: RuleCode;
}

const MIN = 60_000;

/** The foreign exchange market stands still on Christmas and New Year, from 17:00 New York the day before. */
const HOLIDAYS = [
  { mo: 12, d: 25 },
  { mo: 1, d: 1 },
];

export function isHoliday(at: number): boolean {
  const ny = parts(at, 'America/New_York');
  // From 17:00 New York the trading day is already the next calendar day.
  const trading = addDays(ny.y, ny.mo, ny.d, ny.h >= 17 ? 1 : 0);
  return HOLIDAYS.some((h) => h.mo === trading.mo && h.d === trading.d);
}

/** Trading instances from two days before to six days after, which covers a weekend next to a holiday. */
function instances(def: Definition, now: number) {
  const local = parts(now, def.tz);
  const out: { start: number; end: number }[] = [];
  for (let k = -2; k <= 6; k++) {
    const day = addDays(local.y, local.mo, local.d, k);
    if (day.wd === 0 || day.wd === 6) continue;
    const start = zonedToUtc(day.y, day.mo, day.d, def.from, 0, def.tz);
    const end = zonedToUtc(day.y, day.mo, day.d, def.to, 0, def.tz);
    // A session that would mostly fall inside a holiday does not trade.
    if (!isHoliday((start + end) / 2)) out.push({ start, end });
  }
  return out;
}

function checkRule(rules: Rules | undefined, open: SessionState[], now: number): RuleCode {
  if (!rules?.enabled) return 'off';
  if (!open.length) return 'closed';
  const allowed = rules.allowed.length ? open.filter((s) => rules.allowed.includes(s.id)) : open;
  const first = allowed[0];
  if (!first) return 'session';
  const early = (s: SessionState) => now - s.start < rules.firstMinutes * MIN;
  if (allowed.some((s) => !early(s) && s.msLeft > rules.lastMinutes * MIN)) return 'ok';
  return early(first) ? 'early' : 'late';
}

export function getSnapshot(now: number, tz: string, rules?: Rules): Snapshot {
  const local = parts(now, tz);
  const tomorrow = addDays(local.y, local.mo, local.d, 1);
  const dayStart = zonedToUtc(local.y, local.mo, local.d, 0, 0, tz);
  const dayEnd = zonedToUtc(tomorrow.y, tomorrow.mo, tomorrow.d, 0, 0, tz);
  const percent = (ms: number) => ((ms - dayStart) / (dayEnd - dayStart)) * 100;

  const sessions = DEFINITIONS.map((def): SessionState => {
    const all = instances(def, now);
    const current = all.find((i) => i.start <= now && now < i.end);
    const ref = current ?? all.find((i) => i.start > now)!;
    const bars = all
      .map((i) => ({ a: Math.max(i.start, dayStart), b: Math.min(i.end, dayEnd) }))
      .filter((i) => i.b > i.a)
      .map((i) => ({ from: percent(i.a), size: percent(i.b) - percent(i.a) }));
    return {
      id: def.id,
      open: Boolean(current),
      start: ref.start,
      end: ref.end,
      msLeft: (current ? ref.end : ref.start) - now,
      bars,
    };
  });

  const open = sessions.filter((s) => s.open);
  const active = open.map((s) => s.id);
  const soonest = [...sessions].sort((a, b) => a.msLeft - b.msLeft)[0]!;
  const strongest = Math.max(0, ...DEFINITIONS.filter((d) => active.includes(d.id)).map((d) => d.liquidity));

  return {
    now,
    sessions,
    active,
    overlap:
      open.length > 1
        ? {
            ids: active,
            msLeft: Math.min(...open.map((s) => s.msLeft)),
            londonNewYork: active.includes('london') && active.includes('newyork'),
          }
        : null,
    next: { id: soonest.id, type: soonest.open ? 'close' : 'open', msLeft: soonest.msLeft },
    liquidity: open.length > 1 ? Math.min(5, strongest + 1) : strongest,
    marketClosed: !open.length && soonest.msLeft > 120 * MIN,
    reopensAt: now + soonest.msLeft,
    nowAt: percent(now),
    rule: checkRule(rules, open, now),
  };
}

/** High-volume warning around the New York open: 15 minutes before until 60 minutes after. */
export function newYorkPhase(snapshot: Snapshot): 'before' | 'open' | null {
  const ny = snapshot.sessions.find((s) => s.id === 'newyork')!;
  if (!ny.open) return ny.msLeft <= 15 * MIN ? 'before' : null;
  return snapshot.now - ny.start <= 60 * MIN ? 'open' : null;
}

/** Open or close events that are due within `minutes` and have not been announced. */
export function dueAlerts(snapshot: Snapshot, fired: Set<string>, minutes = [15, 5]) {
  const due: { id: SessionId; type: 'open' | 'close'; minutes: number; key: string }[] = [];
  for (const s of snapshot.sessions) {
    const passed = minutes.filter((m) => s.msLeft <= m * MIN);
    if (!passed.length) continue;
    const type = s.open ? 'close' : 'open';
    const at = s.open ? s.end : s.start;
    const fresh = passed.filter((m) => !fired.has(`${s.id}.${at}.${m}`));
    passed.forEach((m) => fired.add(`${s.id}.${at}.${m}`));
    if (fresh.length) {
      const m = Math.min(...fresh);
      due.push({ id: s.id, type, minutes: m, key: `sessions.${s.id}:${at}.${m}` });
    }
  }
  return due;
}
