import { z } from 'zod';

/** Limits equal the database constraints of journal_entries. */
export const TITLE_MAX = 200;
export const BODY_MAX = 20000;
export const PAGE_SIZE = 50;

export const SYMBOL_PATTERN = /^[A-Z0-9./]{2,12}$/;
export const EMOTIONS = ['calm', 'confident', 'fear', 'greed', 'revenge', 'tired'] as const;

const column = <T extends z.ZodType>(type: T) => type.nullable().default(null);
const num = () =>
  z
    .preprocess((v) => (v === undefined || v === null ? null : Number(v)), z.number().nullable())
    .default(null);

/** The optional trade columns. A row with a symbol is a trade; without one it is a note. */
export const tradeShape = {
  symbol: column(z.string()),
  direction: column(z.enum(['buy', 'sell'])),
  volume: num(),
  entry_price: num(),
  exit_price: num(),
  stop_loss: num(),
  take_profit: num(),
  pnl: num(),
  commission: num(),
  swap: num(),
  traded_at: column(z.string()),
  followed_plan: column(z.boolean()),
  emotion: column(z.enum(EMOTIONS)),
};
const tradeObject = z.object(tradeShape);
export type Trade = z.infer<typeof tradeObject>;
export const TRADE_COLUMNS = Object.keys(tradeShape).join(',');
export const NO_TRADE: Trade = tradeObject.parse({});

export const entrySummarySchema = z.object({
  ...tradeShape,
  id: z.string(),
  title: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type EntrySummary = z.infer<typeof entrySummarySchema>;

export const entrySchema = entrySummarySchema.extend({ body: z.string() });
export type Entry = z.infer<typeof entrySchema>;

/** Counted like the database counts (code points, not UTF-16 units). */
const length = (text: string) => [...text].length;

export const entryInputSchema = z.object({
  title: z
    .string()
    .trim()
    .refine((v) => v !== '', 'titleRequired')
    .refine((v) => length(v) <= TITLE_MAX, 'titleTooLong'),
  body: z.string().refine((v) => length(v) <= BODY_MAX, 'bodyTooLong'),
});
export type EntryInput = z.infer<typeof entryInputSchema> & { trade?: Trade };

export const isEntryId = (value: string): boolean => z.uuid().safeParse(value).success;
