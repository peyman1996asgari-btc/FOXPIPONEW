import { z } from 'zod';
import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';

// The only file of this module that talks to Supabase. Who may read or write is decided by RLS.
export const articleSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title_fa: z.string(),
  summary_fa: z.string(),
  body_fa: z.string(),
  title_en: z.string(),
  summary_en: z.string(),
  body_en: z.string(),
  published: z.boolean(),
  created_at: z.string(),
});
export type Article = z.infer<typeof articleSchema>;

const text = (max: number) => z.string().trim().max(max, 'tooLong');
const required = (max: number) => text(max).min(1, 'required');
export const articleInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .max(80, 'tooLong')
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'slug'),
  title_fa: required(200),
  summary_fa: text(500),
  body_fa: text(30000),
  title_en: required(200),
  summary_en: text(500),
  body_en: text(30000),
  published: z.boolean(),
});
export type ArticleInput = z.infer<typeof articleInputSchema>;

const COLUMNS = 'id,slug,title_fa,summary_fa,body_fa,title_en,summary_en,body_en,published,created_at';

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

const rows = (data: unknown): Article[] => {
  const parsed = z.array(articleSchema).safeParse(data ?? []);
  if (!parsed.success) throw new AppError('UNKNOWN', 'INVALID_RESPONSE');
  return parsed.data;
};

export const listArticles = (): Promise<Article[]> =>
  guard(async () => {
    const { data, error } = await client()
      .from('articles')
      .select(COLUMNS)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    return rows(data);
  });

export const saveArticle = (id: string | null, input: ArticleInput): Promise<void> =>
  guard(async () => {
    const table = client().from('articles');
    const { data, error } = await (id ? table.update(input).eq('id', id) : table.insert(input)).select('id');
    if (error) throw error;
    if (!data?.length) throw new AppError('FORBIDDEN');
  });

export const deleteArticle = (id: string): Promise<void> =>
  guard(async () => {
    const { data, error } = await client().from('articles').delete().eq('id', id).select('id');
    if (error) throw error;
    if (!data?.length) throw new AppError('FORBIDDEN');
  });
