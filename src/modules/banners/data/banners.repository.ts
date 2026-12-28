import { z } from 'zod';
import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';

// The only file of this module that talks to the banners table. Who may read or write is decided by RLS.
export const AUDIENCES = ['guests', 'members', 'all'] as const;
export const ARTS = ['plan', 'protect', 'review', 'markets'] as const;

export const bannerSchema = z.object({
  id: z.string(),
  audience: z.enum(AUDIENCES),
  position: z.number(),
  title_fa: z.string(),
  title_en: z.string(),
  text_fa: z.string(),
  text_en: z.string(),
  button_fa: z.string(),
  button_en: z.string(),
  link: z.string(),
  art: z.enum(ARTS),
  image_path: z.string().nullable(),
  archived: z.boolean(),
});
export type Banner = z.infer<typeof bannerSchema>;

const text = (max: number) => z.string().trim().max(max, 'tooLong');
export const bannerInputSchema = bannerSchema.omit({ id: true }).extend({
  position: z.number().int('number').min(0, 'number').max(999, 'number'),
  title_fa: text(120).min(1, 'required'),
  title_en: text(120).min(1, 'required'),
  text_fa: text(240),
  text_en: text(240),
  button_fa: text(40),
  button_en: text(40),
  // Inside this site only (the database checks the same).
  link: z
    .string()
    .trim()
    .refine((v) => v === '' || (/^\/[a-z0-9/_-]{0,120}$/.test(v) && !v.startsWith('//')), 'link'),
});
export type BannerInput = z.infer<typeof bannerInputSchema>;

const COLUMNS =
  'id,audience,position,title_fa,title_en,text_fa,text_en,button_fa,button_en,link,art,image_path,archived';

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

export const listBanners = (): Promise<Banner[]> =>
  guard(async () => {
    const { data, error } = await client()
      .from('banners')
      .select(COLUMNS)
      .order('position', { ascending: true })
      .order('created_at', { ascending: true })
      .limit(50);
    if (error) throw error;
    const parsed = z.array(bannerSchema).safeParse(data ?? []);
    if (!parsed.success) throw new AppError('UNKNOWN', 'INVALID_RESPONSE');
    return parsed.data;
  });

export const saveBanner = (id: string | null, input: BannerInput): Promise<void> =>
  guard(async () => {
    const table = client().from('banners');
    const { data, error } = await (id ? table.update(input).eq('id', id) : table.insert(input)).select('id');
    if (error) throw error;
    if (!data?.length) throw new AppError('FORBIDDEN');
  });

export const deleteBanner = (id: string): Promise<void> =>
  guard(async () => {
    const { data, error } = await client().from('banners').delete().eq('id', id).select('id');
    if (error) throw error;
    if (!data?.length) throw new AppError('FORBIDDEN');
  });
