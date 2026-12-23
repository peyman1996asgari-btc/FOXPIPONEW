import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';
import { moduleRowSchema, toMessage } from './modules.schemas';
import type { ModuleChange, ModuleRow } from './modules.schemas';

// The only file of this module that talks to Supabase.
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

export const listModuleRows = (): Promise<ModuleRow[]> =>
  guard(async () => {
    const { data, error } = await client()
      .from('module_state')
      .select('module_id,status,message,eta,updated_at')
      .order('module_id');
    if (error) throw error;
    return (Array.isArray(data) ? data : []).flatMap((r) => {
      const p = moduleRowSchema.safeParse(r);
      return p.success ? [p.data] : [];
    });
  });

/** Changes one module. The page may say "saved" only when a row really changed: RLS hides rows from non-admins, so zero rows means FORBIDDEN. The audit_log row is written by a database trigger. */
export const updateModuleState = (moduleId: string, change: ModuleChange): Promise<ModuleRow> =>
  guard(async () => {
    const { data, error } = await client()
      .from('module_state')
      .update({ status: change.status, message: toMessage(change), eta: change.eta })
      .eq('module_id', moduleId)
      .select('module_id,status,message,eta,updated_at');
    if (error) throw error;
    const parsed = moduleRowSchema.safeParse(Array.isArray(data) ? data[0] : undefined);
    if (!parsed.success) throw new AppError('FORBIDDEN');
    return parsed.data;
  });
