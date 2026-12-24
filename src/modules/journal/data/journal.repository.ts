import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';
import { PAGE_SIZE, entrySchema, entrySummarySchema, isEntryId } from './journal.schemas';
import type { Entry, EntryInput, EntrySummary } from './journal.schemas';

// The only file of this module that talks to Supabase. Ownership is enforced by RLS, not here.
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

/** A response that does not match the schema is an error, never silently dropped entries. */
function parse<T>(schema: { safeParse: (v: unknown) => { success: boolean; data?: T } }, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new AppError('UNKNOWN', 'INVALID_RESPONSE');
  return result.data as T;
}

const first = (data: unknown): unknown => (Array.isArray(data) ? data[0] : undefined);

/** Newest first. `from` is the number of entries already shown. */
export const listEntries = (from = 0, limit = PAGE_SIZE): Promise<EntrySummary[]> =>
  guard(async () => {
    const { data, error } = await client()
      .from('journal_entries')
      .select('id,title,created_at,updated_at')
      .order('created_at', { ascending: false })
      .order('id')
      .range(from, from + limit - 1);
    if (error) throw error;
    return (Array.isArray(data) ? data : []).map((row) => parse(entrySummarySchema, row));
  });

export const getEntry = (id: string): Promise<Entry> =>
  guard(async () => {
    if (!isEntryId(id)) throw new AppError('NOT_FOUND');
    const { data, error } = await client()
      .from('journal_entries')
      .select('id,title,body,created_at,updated_at')
      .eq('id', id)
      .limit(1);
    if (error) throw error;
    if (!first(data)) throw new AppError('NOT_FOUND');
    return parse(entrySchema, first(data));
  });

export const createEntry = (input: EntryInput): Promise<Entry> =>
  guard(async () => {
    const { data, error } = await client()
      .from('journal_entries')
      .insert({ title: input.title, body: input.body })
      .select('id,title,body,created_at,updated_at');
    if (error) throw error;
    return parse(entrySchema, first(data));
  });

export const updateEntry = (id: string, input: EntryInput): Promise<Entry> =>
  guard(async () => {
    const { data, error } = await client()
      .from('journal_entries')
      .update({ title: input.title, body: input.body })
      .eq('id', id)
      .select('id,title,body,created_at,updated_at');
    if (error) throw error;
    // Zero rows: the entry is gone, or is not this person's.
    if (!first(data)) throw new AppError('NOT_FOUND');
    return parse(entrySchema, first(data));
  });

export const deleteEntry = (id: string): Promise<void> =>
  guard(async () => {
    const { data, error } = await client().from('journal_entries').delete().eq('id', id).select('id');
    if (error) throw error;
    // RLS skips a row silently (closed module, or already gone): never report it as deleted.
    if (!first(data)) throw new AppError('FORBIDDEN');
  });
