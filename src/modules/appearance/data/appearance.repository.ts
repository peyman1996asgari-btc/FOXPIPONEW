import { z } from 'zod';
import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';
import { SOCIAL_PLATFORMS } from '@/core/site/config';
import type { SocialLink } from '@/core/site/config';
import type { SiteSettings } from '@/core/site/settings';

function client() {
  const supabase = getSupabase();
  if (!supabase) throw new AppError('UNKNOWN', 'NOT_CONFIGURED');
  return supabase;
}

/** Writes the one site_settings row. The database lets only admins do it. */
export async function saveSiteSettings(next: SiteSettings): Promise<void> {
  try {
    const { data, error } = await client()
      .from('site_settings')
      .update({
        motion_enabled: next.motionEnabled,
        motion_speed: next.motionSpeed,
        clock_style: next.clockStyle,
        config: next.config,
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

const rows = z.array(z.object({ platform: z.enum(SOCIAL_PLATFORMS), url: z.string(), visible: z.boolean() }));

/** All five social rows, hidden ones too. The database shows those only to the Owner. */
export async function listSocial(): Promise<SocialLink[]> {
  try {
    const { data, error } = await client().from('site_social').select('platform,url,visible');
    if (error) throw error;
    const parsed = rows.safeParse(data ?? []);
    if (!parsed.success) throw new AppError('UNKNOWN', 'INVALID_RESPONSE');
    return SOCIAL_PLATFORMS.map(
      (platform) => parsed.data.find((r) => r.platform === platform) ?? { platform, url: '', visible: false },
    );
  } catch (error) {
    throw toAppError(error);
  }
}

export async function saveSocial(links: SocialLink[]): Promise<void> {
  try {
    for (const link of links) {
      const { data, error } = await client()
        .from('site_social')
        .update({ url: link.url, visible: link.visible, updated_at: new Date().toISOString() })
        .eq('platform', link.platform)
        .select('platform');
      if (error) throw error;
      if (!data?.length) throw new AppError('FORBIDDEN');
    }
  } catch (error) {
    throw toAppError(error);
  }
}
