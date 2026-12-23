import { z } from 'zod';
import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';
import type { ModuleStateRow } from './types';

/** Longest custom status text (architecture 9.2). */
const MAX_MESSAGE = 280;

const text = z.string().max(MAX_MESSAGE);
const rowSchema = z.object({
  module_id: z.string().regex(/^[a-z][a-z0-9-]{1,31}$/),
  status: z.enum(['enabled', 'disabled', 'updating']),
  message: z.object({ fa: text, en: text }).nullable(),
  eta: z.string().nullable(),
});

/** Checks the rows Supabase returned and turns them into camelCase. A single bad row fails the whole load, so the last known rows stay. */
export function parseModuleStateRows(data: unknown): ModuleStateRow[] {
  const parsed = z.array(rowSchema).safeParse(data);
  if (!parsed.success) throw new AppError('VALIDATION_FAILED', parsed.error);
  return parsed.data.map((r) => ({
    moduleId: r.module_id,
    status: r.status,
    message: r.message,
    eta: r.eta,
  }));
}

/** The loader for moduleStateStore, or null when Supabase is not configured. module_state is readable without signing in (RLS), so it works for everyone. */
export function createModuleStateLoader(): (() => Promise<ModuleStateRow[]>) | null {
  if (!getSupabase()) return null;
  return async () => {
    try {
      const supabase = getSupabase();
      if (!supabase) throw new AppError('UNKNOWN', 'NOT_CONFIGURED');
      const { data, error } = await supabase.from('module_state').select('module_id,status,message,eta');
      if (error) throw error;
      return parseModuleStateRows(data);
    } catch (error) {
      throw toAppError(error);
    }
  };
}
