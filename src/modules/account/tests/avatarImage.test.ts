import { describe, expect, test } from 'vitest';
import {
  MAX_INPUT_BYTES,
  avatarObjectName,
  checkAvatarFile,
  sniffImageType,
  squareCrop,
} from '../lib/avatarImage';

const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPG = [0xff, 0xd8, 0xff, 0xe0];
const WEBP = [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50];

describe('image type from the first bytes', () => {
  test('png, jpeg and webp are recognised', () => {
    expect(sniffImageType(bytes(...PNG))).toBe('png');
    expect(sniffImageType(bytes(...JPG))).toBe('jpeg');
    expect(sniffImageType(bytes(...WEBP))).toBe('webp');
  });
  test('svg, gif, html and empty are not images we accept', () => {
    expect(sniffImageType(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBeNull();
    expect(sniffImageType(new TextEncoder().encode('GIF89a......'))).toBeNull();
    expect(sniffImageType(new TextEncoder().encode('<html><script>alert(1)</script>'))).toBeNull();
    expect(sniffImageType(new Uint8Array())).toBeNull();
  });
});

describe('file check', () => {
  test('a script renamed .png is refused even with an image content type', async () => {
    const f = new File(['<script>alert(1)</script>'], 'a.png', { type: 'image/png' });
    expect(await checkAvatarFile(f)).toEqual({ ok: false, problem: 'NOT_AN_IMAGE' });
  });
  test('empty and oversize files are refused before decoding', async () => {
    expect(await checkAvatarFile(new File([], 'a.png'))).toEqual({ ok: false, problem: 'EMPTY' });
    const big = { size: MAX_INPUT_BYTES + 1, slice: () => new Blob() } as unknown as Blob;
    expect(await checkAvatarFile(big)).toEqual({ ok: false, problem: 'TOO_BIG' });
  });
  test('a real png header passes', async () => {
    expect(await checkAvatarFile(new File([bytes(...PNG)], 'a.bin'))).toEqual({ ok: true, kind: 'png' });
  });
});

test('square crop is centered', () => {
  expect(squareCrop(800, 600)).toEqual({ sx: 100, sy: 0, side: 600 });
  expect(squareCrop(600, 800)).toEqual({ sx: 0, sy: 100, side: 600 });
  expect(squareCrop(500, 500)).toEqual({ sx: 0, sy: 0, side: 500 });
});

test('object names match the storage policy pattern', () => {
  const id = '123e4567-e89b-12d3-a456-426614174000';
  const name = avatarObjectName(id, 'webp', new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]));
  expect(name).toMatch(/^[0-9a-f-]{36}\/avatar-[0-9a-f]{8,32}\.(png|jpg|webp)$/);
  expect(name.startsWith(`${id}/`)).toBe(true);
});
