import { afterEach, expect, test } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseForTests } from '@/core/api/supabase';
import { listModuleRows, updateModuleState } from '../data/modules.repository';

afterEach(() => setSupabaseForTests(undefined));

function fake(result: { data?: unknown; error?: unknown }, sent: unknown[] = []) {
  const b: Record<string, unknown> = {};
  for (const m of ['select', 'update', 'eq', 'order'])
    b[m] = (...a: unknown[]) => {
      if (m === 'update') sent.push(a[0]);
      return b;
    };
  b.then = (res: (v: unknown) => unknown) => res({ data: result.data ?? null, error: result.error ?? null });
  setSupabaseForTests({ from: () => b } as unknown as SupabaseClient);
  return sent;
}

const row = {
  module_id: 'journal',
  status: 'disabled',
  message: null,
  eta: null,
  updated_at: '2026-12-21T00:00:00Z',
};
const change = { status: 'disabled', messageFa: '', messageEn: '', eta: null } as const;

test('lists rows and drops malformed ones', async () => {
  fake({ data: [row, { module_id: 5 }] });
  expect(await listModuleRows()).toHaveLength(1);
});

test('an update that matched no row (RLS) is FORBIDDEN, never success', async () => {
  fake({ data: [] });
  await expect(updateModuleState('journal', change)).rejects.toMatchObject({ code: 'FORBIDDEN' });
});

test('a database permission error is FORBIDDEN too', async () => {
  fake({ error: { code: '42501' } });
  await expect(updateModuleState('journal', change)).rejects.toMatchObject({ code: 'FORBIDDEN' });
});

test('a confirmed update returns the stored row and sends only status, message and eta', async () => {
  const sent = fake({ data: [{ ...row, status: 'updating' }] });
  const saved = await updateModuleState('journal', {
    ...change,
    status: 'updating',
    messageFa: 'الف',
    messageEn: 'a',
  });
  expect(saved.status).toBe('updating');
  expect(sent[0]).toEqual({ status: 'updating', message: { fa: 'الف', en: 'a' }, eta: null });
});
