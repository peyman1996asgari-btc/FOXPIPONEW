import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';
import type { SiteSettings } from '@/core/site/settings';

/** Writes the one site_settings row. The database lets only admins do it. */
export async function saveSiteSettings(next: SiteSettings): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) throw new AppError('UNKNOWN', 'NOT_CONFIGURED');
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .update({
        motion_enabled: next.motionEnabled,
        motion_speed: next.motionSpeed,
        clock_style: next.clockStyle,
        updated_at: new Date().toISOString(),
      })
      .eq('id', true)
      .select('id');
    if (error) throw error;
    if (!data?.length) throw new AppError('FORBIDDEN');
  } catch (error) {
    throw toAppError(error);
  }
}
