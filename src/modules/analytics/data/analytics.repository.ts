import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';
import { summarySchema } from './analytics.schemas';
import type { Bucket, Summary } from './analytics.schemas';

// The only file of this module that talks to Supabase. All three functions are SQL functions; no table is read from the browser.
function client() {
  const supabase = getSupabase();
  if (!supabase) throw new AppError('UNKNOWN', 'NOT_CONFIGURED');
  return supabase;
}

export async function loadSummary(rangeDays: number, bucket: Bucket): Promise<Summary> {
  try {
    const { data, error } = await client().rpc('analytics_summary', {
      p_range_days: rangeDays,
      p_bucket: bucket,
    });
    if (error) throw error;
    const parsed = summarySchema.safeParse(data);
    if (!parsed.success) throw new AppError('UNKNOWN', parsed.error);
    return parsed.data;
  } catch (error) {
    throw toAppError(error);
  }
}

/** Fire and forget: counting a visit must never disturb the page, so every problem is swallowed here. */
export async function trackView(path: string, visitor: string): Promise<void> {
  try {
    await client().rpc('analytics_track_view', { p_path: path, p_visitor: visitor });
  } catch {
    // ignore
  }
}

export async function noteSession(): Promise<boolean> {
  try {
    const { error } = await client().rpc('analytics_note_session');
    return !error;
  } catch {
    return false;
  }
}
