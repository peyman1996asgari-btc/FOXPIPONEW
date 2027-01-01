import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';
import { UPLOAD_PATH } from '@/core/site/config';
import { checkImage, encodeImage } from '@/shared/media/image';

// Icons and clips the admins upload for the whole site (bucket "site"). The database decides who may write.
const BUCKET = 'site';
export const ICON_MAX_INPUT = 2 * 1024 * 1024;
export const VIDEO_MAX = 4 * 1024 * 1024;
const VIDEO_TYPES: Record<string, string> = { 'video/mp4': 'mp4', 'video/webm': 'webm' };

export type MediaProblem = 'ICON_TYPE' | 'ICON_BIG' | 'VIDEO_TYPE' | 'VIDEO_BIG';

export const iconProblem = (file: File): MediaProblem | null => {
  const problem = checkImage(file, ICON_MAX_INPUT);
  return problem === 'TOO_BIG' ? 'ICON_BIG' : problem ? 'ICON_TYPE' : null;
};

export const videoProblem = (file: File): MediaProblem | null => {
  if (!VIDEO_TYPES[file.type] || file.size === 0) return 'VIDEO_TYPE';
  return file.size > VIDEO_MAX ? 'VIDEO_BIG' : null;
};

function client() {
  const supabase = getSupabase();
  if (!supabase) throw new AppError('UNKNOWN', 'NOT_CONFIGURED');
  return supabase;
}

const randomName = (folder: 'icons' | 'videos', ext: string): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return `${folder}/${[...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')}.${ext}`;
};

async function upload(path: string, body: Blob, contentType: string): Promise<string> {
  const { error } = await client()
    .storage.from(BUCKET)
    .upload(path, body, { contentType, cacheControl: '31536000' });
  if (error) throw error;
  return path;
}

/** An icon is scaled to at most 256 pixels and keeps its transparency. Returns the path inside the bucket. */
export async function uploadIcon(file: File): Promise<string> {
  try {
    const { blob, ext } = await encodeImage(file, 256, true);
    return await upload(randomName('icons', ext), blob, blob.type);
  } catch (error) {
    throw toAppError(error);
  }
}

export async function uploadVideo(file: File): Promise<string> {
  try {
    const ext = VIDEO_TYPES[file.type];
    if (!ext) throw new AppError('UNKNOWN', 'VIDEO_TYPE');
    return await upload(randomName('videos', ext), file, file.type);
  } catch (error) {
    throw toAppError(error);
  }
}

/** The public address of an uploaded file, or null for anything that is not one. */
export function siteMediaUrl(path: string | undefined): string | null {
  const supabase = getSupabase();
  return path && supabase && UPLOAD_PATH.test(path)
    ? supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
    : null;
}
