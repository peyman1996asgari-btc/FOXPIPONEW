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
  image_path: z.string().nullable(),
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
  image_path: z.string().nullable(),
});
export type ArticleInput = z.infer<typeof articleInputSchema>;

const COLUMNS =
  'id,slug,title_fa,summary_fa,body_fa,title_en,summary_en,body_en,published,image_path,created_at';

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

// Likes and comments have no table access: the functions below are the only way, and they check everything again.
const statSchema = z.object({
  article_id: z.string(),
  likes: z.coerce.number(),
  comments: z.coerce.number(),
  liked: z.boolean(),
});
export type ArticleStat = z.infer<typeof statSchema>;

const commentSchema = z.object({
  id: z.string(),
  author: z.string(),
  avatar: z.string().nullable(),
  body: z.string(),
  status: z.enum(['ok', 'pending']),
  mine: z.boolean(),
  created_at: z.string(),
});
export type Comment = z.infer<typeof commentSchema>;

const queuedSchema = z.object({
  id: z.string(),
  article_title: z.string(),
  author: z.string(),
  body: z.string(),
  created_at: z.string(),
});
export type QueuedComment = z.infer<typeof queuedSchema>;

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new AppError('UNKNOWN', 'INVALID_RESPONSE');
  return parsed.data;
}

function answer<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error;
  return data;
}

export const listStats = (): Promise<ArticleStat[]> =>
  guard(async () => parse(z.array(statSchema), answer(await client().rpc('articles_stats')) ?? []));

export const toggleLike = (id: string): Promise<boolean> =>
  guard(async () => answer(await client().rpc('articles_toggle_like', { target: id })) === true);

export const listComments = (id: string): Promise<Comment[]> =>
  guard(async () =>
    parse(z.array(commentSchema), answer(await client().rpc('articles_comment_list', { target: id })) ?? []),
  );

export type CommentProblem = 'length' | 'slow' | 'duplicate';
const PROBLEMS: Record<string, CommentProblem> = { '22023': 'length', '53400': 'slow', '23505': 'duplicate' };

/** 'ok' shown at once, 'pending' waits for a manager; a known refusal is returned by name. */
export const addComment = (id: string, message: string): Promise<'ok' | 'pending' | CommentProblem> =>
  guard(async () => {
    const { data, error } = await client().rpc('articles_comment_add', { target: id, message });
    if (error) {
      const known = PROBLEMS[error.code ?? ''];
      if (known) return known;
      throw error;
    }
    return data === 'pending' ? 'pending' : 'ok';
  });

export const deleteComment = (id: string): Promise<void> =>
  guard(async () => void answer(await client().rpc('articles_comment_delete', { target: id })));
export const reportComment = (id: string): Promise<void> =>
  guard(async () => void answer(await client().rpc('articles_comment_report', { target: id })));
export const approveComment = (id: string): Promise<void> =>
  guard(async () => void answer(await client().rpc('articles_comment_approve', { target: id })));
export const commentQueue = (): Promise<QueuedComment[]> =>
  guard(async () => parse(z.array(queuedSchema), answer(await client().rpc('articles_comment_queue')) ?? []));
