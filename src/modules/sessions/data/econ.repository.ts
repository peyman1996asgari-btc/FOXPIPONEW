import { z } from 'zod';
import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';
import type { EconEvent } from '../logic/news';

// The only file of this module that talks to Supabase. Who may read or write is decided by RLS.
const eventRow = z.object({
  id: z.string(),
  source: z.enum(['biquote', 'forexfactory', 'manual']),
  at: z.string(),
  exact_time: z.boolean(),
  country: z.string(),
  currency: z.string(),
  name: z.string(),
  importance: z.number(),
  kind: z.enum(['indicator', 'event', 'holiday']),
  unit: z.string(),
  multiplier: z.string(),
  actual: z.coerce.number().nullable(),
  forecast: z.coerce.number().nullable(),
  previous: z.coerce.number().nullable(),
  hidden: z.boolean(),
  importance_override: z.number().nullable(),
  note_fa: z.string().nullable(),
  note_en: z.string().nullable(),
});
type EventRow = z.infer<typeof eventRow>;

const configRow = z.object({
  enabled: z.boolean(),
  source: z.enum(['biquote', 'forexfactory']),
  currencies: z.array(z.string()),
  result_minutes: z.number(),
  before_minutes: z.number(),
  last_run: z.string().nullable(),
  last_count: z.number().nullable(),
  last_error: z.string().nullable(),
});
export type EconConfig = z.infer<typeof configRow>;

const COLUMNS =
  'id,source,at,exact_time,country,currency,name,importance,kind,unit,multiplier,actual,forecast,previous,hidden,importance_override,note_fa,note_en';
const CONFIG = 'enabled,source,currencies,result_minutes,before_minutes,last_run,last_count,last_error';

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

const toEvent = (r: EventRow): EconEvent => ({
  id: r.id,
  source: r.source,
  at: Date.parse(r.at),
  exactTime: r.exact_time,
  country: r.country,
  currency: r.currency,
  name: r.name,
  importance: r.importance_override ?? r.importance,
  kind: r.kind,
  unit: r.unit,
  multiplier: r.multiplier,
  actual: r.actual,
  forecast: r.forecast,
  previous: r.previous,
  hidden: r.hidden,
  noteFa: r.note_fa ?? '',
  noteEn: r.note_en ?? '',
});

export const listEvents = (from: number, to: number): Promise<EconEvent[]> =>
  guard(async () => {
    const { data, error } = await client()
      .from('econ_events')
      .select(COLUMNS)
      .gte('at', new Date(from).toISOString())
      .lt('at', new Date(to).toISOString())
      .order('at', { ascending: true })
      .limit(1000);
    if (error) throw error;
    const parsed = z.array(eventRow).safeParse(data ?? []);
    if (!parsed.success) throw new AppError('UNKNOWN', 'INVALID_RESPONSE');
    return parsed.data.map(toEvent);
  });

export const readConfig = (): Promise<EconConfig> =>
  guard(async () => {
    const { data, error } = await client().from('econ_config').select(CONFIG).maybeSingle();
    if (error) throw error;
    const parsed = configRow.safeParse(data);
    if (!parsed.success) throw new AppError('UNKNOWN', 'INVALID_RESPONSE');
    return parsed.data;
  });

export const saveConfig = (
  patch: Pick<EconConfig, 'enabled' | 'source' | 'currencies' | 'result_minutes' | 'before_minutes'>,
): Promise<void> =>
  guard(async () => {
    const { data, error } = await client().from('econ_config').update(patch).eq('id', true).select('enabled');
    if (error) throw error;
    if (!data?.length) throw new AppError('FORBIDDEN');
  });

/** Downloads now; returns the number of stored rows, or -1 when the provider could not be read. */
export const refreshNow = (): Promise<number> =>
  guard(async () => {
    const { data, error } = await client().rpc('econ_refresh_now');
    if (error) throw error;
    return Number(data);
  });

export interface ManualEvent {
  at: string;
  currency: string;
  name: string;
  importance: number;
  forecast: number | null;
  previous: number | null;
  note_fa: string;
  note_en: string;
}

export const addEvent = (event: ManualEvent): Promise<void> =>
  guard(async () => {
    const { error } = await client()
      .from('econ_events')
      .insert({ ...event, id: `manual:${crypto.randomUUID()}`, source: 'manual' });
    if (error) throw error;
  });

export const updateEvent = (
  id: string,
  patch: {
    hidden?: boolean;
    importance_override?: number | null;
    note_fa?: string;
    note_en?: string;
    actual?: number | null;
  },
): Promise<void> =>
  guard(async () => {
    const { data, error } = await client().from('econ_events').update(patch).eq('id', id).select('id');
    if (error) throw error;
    if (!data?.length) throw new AppError('FORBIDDEN');
  });

export const deleteEvent = (id: string): Promise<void> =>
  guard(async () => {
    const { data, error } = await client().from('econ_events').delete().eq('id', id).select('id');
    if (error) throw error;
    if (!data?.length) throw new AppError('FORBIDDEN');
  });
