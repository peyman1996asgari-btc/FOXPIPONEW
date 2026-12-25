/** Reads the journal of 0.17.4.3 (its export file, or the text of the `bitpey_journal` storage key). */
import { z } from 'zod';
import { normalizeDigits } from '@/shared/format/number';
import { BODY_MAX, NO_TRADE, SYMBOL_PATTERN, TITLE_MAX } from '../data/journal.schemas';
import type { EntryInput, Trade } from '../data/journal.schemas';

export const IMPORT_MAX = 500;

const loose = z.union([z.string(), z.number(), z.null()]).optional();
const record = z.object({
  date: z.string().max(40).optional(),
  time: z.string().max(40).optional(),
  sym: z.string().max(40).optional(),
  dir: z.string().max(10).optional(),
  vol: loose,
  entry: loose,
  exit: loose,
  sl: loose,
  tp: loose,
  pl: loose,
  commission: loose,
  swap: loose,
  note: z.string().max(100_000).optional(),
});

const number = (v: z.infer<typeof loose>, max: number, min = 0): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(normalizeDigits(String(v)));
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};
const price = (v: z.infer<typeof loose>) => number(v, 1e8, 1e-9);

/** Returns what can be imported; a file that is not a list of records gives null. */
export function parseLegacy(text: string): EntryInput[] | null {
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
  const list = z.array(z.unknown()).max(IMPORT_MAX).safeParse(data);
  if (!list.success) return null;
  return list.data.flatMap((item) => {
    const parsed = record.safeParse(item);
    if (!parsed.success) return [];
    const r = parsed.data;
    const symbol = (r.sym ?? '').trim().toUpperCase();
    const at = r.date ? new Date(`${r.date}T${r.time || '12:00'}`) : null;
    const trade: Trade = {
      ...NO_TRADE,
      symbol: SYMBOL_PATTERN.test(symbol) ? symbol : null,
      direction: r.dir === 'buy' || r.dir === 'sell' ? r.dir : null,
      volume: number(r.vol, 1e6, 1e-9),
      entry_price: price(r.entry),
      exit_price: price(r.exit),
      stop_loss: price(r.sl),
      take_profit: price(r.tp),
      pnl: number(r.pl, 1e9, -1e9),
      commission: number(r.commission, 1e9),
      swap: number(r.swap, 1e9, -1e9),
      traded_at: at && !Number.isNaN(at.getTime()) ? at.toISOString() : null,
    };
    const title = [trade.symbol, trade.direction, r.date].filter(Boolean).join(' ') || 'Imported';
    return [{ title: title.slice(0, TITLE_MAX), body: (r.note ?? '').slice(0, BODY_MAX), trade }];
  });
}
