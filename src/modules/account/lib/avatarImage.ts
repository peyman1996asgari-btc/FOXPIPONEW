// Avatar upload checks and re-encoding. The browser decodes the picture and draws it again on a 512x512 canvas, so metadata
// (location, camera) and any hidden content are dropped. SVG and GIF are refused.
export const MAX_INPUT_BYTES = 5 * 1024 * 1024;
export const MAX_OUTPUT_BYTES = 2 * 1024 * 1024; // equals the bucket limit
export const AVATAR_SIZE = 512;

export type ImageKind = 'png' | 'jpeg' | 'webp';

/** What the first bytes say the file is (the file name and the declared type are not trusted). */
export function sniffImageType(b: Uint8Array): ImageKind | null {
  if (
    b.length >= 8 &&
    b[0] === 0x89 &&
    b[1] === 0x50 &&
    b[2] === 0x4e &&
    b[3] === 0x47 &&
    b[4] === 0x0d &&
    b[5] === 0x0a &&
    b[6] === 0x1a &&
    b[7] === 0x0a
  )
    return 'png';
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (
    b.length >= 12 &&
    b[0] === 0x52 &&
    b[1] === 0x49 &&
    b[2] === 0x46 &&
    b[3] === 0x46 &&
    b[8] === 0x57 &&
    b[9] === 0x45 &&
    b[10] === 0x42 &&
    b[11] === 0x50
  )
    return 'webp';
  return null;
}

export type AvatarFileProblem = 'EMPTY' | 'TOO_BIG' | 'NOT_AN_IMAGE';

export async function checkAvatarFile(
  file: Blob,
): Promise<{ ok: true; kind: ImageKind } | { ok: false; problem: AvatarFileProblem }> {
  if (file.size === 0) return { ok: false, problem: 'EMPTY' };
  if (file.size > MAX_INPUT_BYTES) return { ok: false, problem: 'TOO_BIG' };
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const kind = sniffImageType(head);
  return kind ? { ok: true, kind } : { ok: false, problem: 'NOT_AN_IMAGE' };
}

/** Largest centered square of a w x h picture. */
export function squareCrop(w: number, h: number): { sx: number; sy: number; side: number } {
  const side = Math.min(w, h);
  return { sx: Math.floor((w - side) / 2), sy: Math.floor((h - side) / 2), side };
}

export interface Encoded {
  blob: Blob;
  ext: 'webp' | 'png';
}

/** Draws the picture again as a 512x512 square and returns webp (or png where webp is not supported). Throws when the file cannot be decoded. */
export async function encodeAvatar(file: Blob): Promise<Encoded> {
  const bitmap = await createImageBitmap(file);
  try {
    const { sx, sy, side } = squareCrop(bitmap.width, bitmap.height);
    if (side < 32) throw new Error('IMAGE_TOO_SMALL');
    const canvas = document.createElement('canvas');
    canvas.width = AVATAR_SIZE;
    canvas.height = AVATAR_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('NO_CANVAS');
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
    const toBlob = (type: string, q?: number) =>
      new Promise<Blob | null>((res) => canvas.toBlob(res, type, q));
    const webp = await toBlob('image/webp', 0.9);
    if (webp && webp.type === 'image/webp' && webp.size <= MAX_OUTPUT_BYTES)
      return { blob: webp, ext: 'webp' };
    const png = await toBlob('image/png');
    if (png && png.size <= MAX_OUTPUT_BYTES) return { blob: png, ext: 'png' };
    throw new Error('ENCODED_TOO_BIG');
  } finally {
    bitmap.close();
  }
}

/** Storage object name that the storage policy accepts: <user id>/avatar-<hex>.<ext>. */
export function avatarObjectName(
  userId: string,
  ext: 'webp' | 'png',
  rand: Uint8Array = crypto.getRandomValues(new Uint8Array(8)),
): string {
  const hex = [...rand].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${userId}/avatar-${hex}.${ext}`;
}
