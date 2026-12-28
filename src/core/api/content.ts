import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';
import { contentName, encodeImage } from '@/shared/media/image';

// Managed content (articles, banners): the pictures and the question "may I edit this?". The database decides again.
const BUCKET = 'content';
export type ContentArea = 'articles' | 'banners';

function client() {
  const supabase = getSupabase();
  if (!supabase) throw new AppError('UNKNOWN', 'NOT_CONFIGURED');
  return supabase;
}

export async function canManage(area: ContentArea): Promise<boolean> {
  try {
    const { data, error } = await client().rpc('can_manage', { area });
    if (error) throw error;
    return data === true;
  } catch (error) {
    throw toAppError(error);
  }
}

/** Shrinks and uploads a picture; returns its path inside the bucket. */
export async function uploadContentImage(area: ContentArea, file: File): Promise<string> {
  try {
    const { blob, ext } = await encodeImage(file);
    const path = contentName(area, ext);
    const { error } = await client()
      .storage.from(BUCKET)
      .upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
    if (error) throw error;
    return path;
  } catch (error) {
    throw toAppError(error);
  }
}

export function contentUrl(path: string | null): string | null {
  const supabase = getSupabase();
  return path && supabase ? supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl : null;
}

/** Best effort: a picture nobody points to any more is only wasted space. */
export async function removeContentImage(path: string | null): Promise<void> {
  if (!path) return;
  try {
    await client().storage.from(BUCKET).remove([path]);
  } catch {
    /* ignore */
  }
}
