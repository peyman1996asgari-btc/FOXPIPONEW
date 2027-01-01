import { z } from 'zod';
import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';
import { SYMBOLS } from '@/shared/market/quotes';

// The only file of this module that talks to Supabase. Ownership is enforced by RLS, not here.
const optional = z.preprocess(
  (v) => (v === null || v === undefined ? null : Number(v)),
  z.number().nullable(),
);
export const tradeSchema = z.object({
  id: z.string(),
  symbol: z.enum(SYMBOLS),
  direction: z.enum(['buy', 'sell']),
  volume: z.coerce.number(),
  entry_price: z.coerce.number(),
  stop_loss: optional,
  take_profit: optional,
  status: z.enum(['open', 'closed']),
  exit_price: optional,
  pnl: optional,
  close_reason: z.enum(['manual', 'stop_loss', 'take_profit']).nullable().default(null),
  opened_at: z.string(),
  closed_at: z.string().nullable().default(null),
});
export type PaperTrade = z.infer<typeof tradeSchema>;
export type NewTrade = Pick<
  PaperTrade,
  'symbol' | 'direction' | 'volume' | 'entry_price' | 'stop_loss' | 'take_profit'
>;
export type CloseReason = NonNullable<PaperTrade['close_reason']>;

const COLUMNS =
  'id,symbol,direction,volume,entry_price,stop_loss,take_profit,status,exit_price,pnl,close_reason,opened_at,closed_at';

function client() {
  const supabase = getSupabase();
  if (!supabase) throw new AppError('UNKNOWN', 'NOT_CONFIGURED');
  return supabase;
}

async function guard<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw toAppError(error);
  }
}

const rows = (data: unknown): PaperTrade[] => {
  const parsed = z.array(tradeSchema).safeParse(data ?? []);
  if (!parsed.success) throw new AppError('UNKNOWN', 'INVALID_RESPONSE');
  return parsed.data;
};

export const listTrades = (): Promise<PaperTrade[]> =>
  guard(async () => {
    const { data, error } = await client()
      .from('paper_trades')
      .select(COLUMNS)
      .order('opened_at', { ascending: false })
      .limit(500);
    if (error) throw error;
    return rows(data);
  });

export const openTrade = (trade: NewTrade): Promise<PaperTrade> =>
  guard(async () => {
    const { data, error } = await client().from('paper_trades').insert(trade).select(COLUMNS);
    if (error) throw error;
    const [row] = rows(data);
    if (!row) throw new AppError('FORBIDDEN');
    return row;
  });

/** Closes only a trade that is still open; null when somebody (another tab) closed it first. */
export const closeTrade = (
  id: string,
  exit_price: number,
  pnl: number,
  close_reason: CloseReason,
): Promise<PaperTrade | null> =>
  guard(async () => {
    const { data, error } = await client()
      .from('paper_trades')
      .update({ status: 'closed', exit_price, pnl, close_reason })
      .eq('id', id)
      .eq('status', 'open')
      .select(COLUMNS);
    if (error) throw error;
    return rows(data)[0] ?? null;
  });

/** Changes the stop and the target of an open trade; null when it is no longer open. */
export const updateLevels = (
  id: string,
  stop_loss: number | null,
  take_profit: number | null,
): Promise<PaperTrade | null> =>
  guard(async () => {
    const { data, error } = await client()
      .from('paper_trades')
      .update({ stop_loss, take_profit })
      .eq('id', id)
      .eq('status', 'open')
      .select(COLUMNS);
    if (error) throw error;
    return rows(data)[0] ?? null;
  });
