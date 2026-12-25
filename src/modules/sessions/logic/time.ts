/** Time-zone arithmetic with Intl only, so daylight saving follows the real exchange calendars. */
const MIN = 60_000;
const formatters = new Map<string, Intl.DateTimeFormat>();

export function parts(ms: number, tz: string) {
  let f = formatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    formatters.set(tz, f);
  }
  const o: Record<string, number> = {};
  for (const p of f.formatToParts(ms)) if (p.type !== 'literal') o[p.type] = Number(p.value);
  return { y: o.year!, mo: o.month!, d: o.day!, h: o.hour! % 24, mi: o.minute!, s: o.second! };
}

function offsetMinutes(tz: string, ms: number): number {
  const p = parts(ms, tz);
  return Math.round((Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000) / MIN);
}

export function zonedToUtc(y: number, mo: number, d: number, h: number, mi: number, tz: string): number {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const first = offsetMinutes(tz, guess);
  const second = offsetMinutes(tz, guess - first * MIN);
  return guess - second * MIN;
}

export function addDays(y: number, mo: number, d: number, k: number) {
  const t = new Date(Date.UTC(y, mo - 1, d + k));
  return { y: t.getUTCFullYear(), mo: t.getUTCMonth() + 1, d: t.getUTCDate(), wd: t.getUTCDay() };
}

const pad = (n: number) => String(n).padStart(2, '0');

export function clockLabel(ms: number, tz: string, seconds = false): string {
  const p = parts(ms, tz);
  return `${pad(p.h)}:${pad(p.mi)}${seconds ? `:${pad(p.s)}` : ''}`;
}

/** A countdown as HH:MM:SS. */
export function duration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

export function gmtLabel(tz: string, ms: number): string {
  const o = offsetMinutes(tz, ms);
  const a = Math.abs(o);
  const m = a % 60;
  return `GMT${o < 0 ? '-' : '+'}${Math.floor(a / 60)}${m ? `:${pad(m)}` : ''}`;
}
