// Prepares a picture before upload: checks the type, scales it down and re-encodes it in the browser, which also
// drops hidden data such as the camera's location.
export type ImageProblem = 'NOT_AN_IMAGE' | 'TOO_BIG' | 'EMPTY' | 'UNREADABLE';

export const CONTENT_MAX_INPUT = 10 * 1024 * 1024;
const MAX_OUTPUT = 2 * 1024 * 1024;
const TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export function checkImage(file: File, maxBytes = CONTENT_MAX_INPUT): ImageProblem | null {
  if (!TYPES.includes(file.type)) return 'NOT_AN_IMAGE';
  if (file.size === 0) return 'EMPTY';
  return file.size > maxBytes ? 'TOO_BIG' : null;
}

/** The target size: the longer side at most `edge`, never enlarged. */
export function fitSize(width: number, height: number, edge: number) {
  const scale = Math.min(1, edge / Math.max(width, height, 1));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export interface EncodedImage {
  blob: Blob;
  ext: 'webp' | 'jpg' | 'png';
}

export async function encodeImage(file: File, edge = 1600, transparent = false): Promise<EncodedImage> {
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = fitSize(bitmap.width, bitmap.height, edge);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas');
    context.drawImage(bitmap, 0, 0, width, height);
    const toBlob = (type: string) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.85));
    let blob = await toBlob('image/webp');
    if (blob && blob.type === 'image/webp' && blob.size <= MAX_OUTPUT) return { blob, ext: 'webp' };
    // JPEG has no transparency, so icons fall back to PNG.
    blob = await toBlob(transparent ? 'image/png' : 'image/jpeg');
    if (!blob || blob.size > MAX_OUTPUT) throw new Error('encode');
    return { blob, ext: transparent ? 'png' : 'jpg' };
  } finally {
    bitmap.close();
  }
}

/** A random file name in the given folder, matching the storage policy. */
export function contentName(folder: 'articles' | 'banners', ext: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return `${folder}/${[...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')}.${ext}`;
}
