import { afterEach, describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseForTests } from '@/core/api/supabase';
import { createEntry, deleteEntry, getEntry, listEntries, updateEntry } from '../data/journal.repository';

const ID = '30000000-0000-4000-8000-000000000001';

/** A query builder that answers every chain with the same result. */
function answer(result: { data: unknown; error: unknown }) {
  const chain: Record<string, unknown> = { then: (ok: (v: unknown) => unknown) => ok(result) };
  for (const name of ['select', 'insert', 'update', 'delete', 'eq', 'order', 'range', 'limit'])
    chain[name] = () => chain;
  setSupabaseForTests({ from: () => chain } as unknown as SupabaseClient);
}

afterEach(() => setSupabaseForTests(undefined));

describe('journal repository', () => {
  it('turns a row level security refusal into FORBIDDEN', async () => {
    answer({ data: null, error: { code: '42501' } });
    await expect(createEntry({ title: 'a', body: '' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
  it('never reports success when no row changed', async () => {
    answer({ data: [], error: null });
    await expect(deleteEntry(ID)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(updateEntry(ID, { title: 'a', body: '' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(getEntry(ID)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
  it('refuses a response of the wrong shape', async () => {
    answer({ data: [{ id: 1 }], error: null });
    await expect(listEntries()).rejects.toMatchObject({ code: 'UNKNOWN' });
  });
});

it('reports a lost connection as NETWORK', async () => {
  answer({ data: null, error: { code: '', message: 'TypeError: Failed to fetch' } });
  await expect(listEntries()).rejects.toMatchObject({ code: 'NETWORK' });
});
