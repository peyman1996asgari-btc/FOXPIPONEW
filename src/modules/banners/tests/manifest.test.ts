import { expect, it } from 'vitest';
import { bannerInputSchema } from '../data/banners.repository';
import type { Banner } from '../data/banners.repository';
import { releaseStep, visibleBanners, wrap } from '../logic/carousel';
import manifest from '../manifest';

const banner: Banner = {
  id: '1',
  audience: 'all',
  position: 1,
  title_fa: 'الف',
  title_en: 'a',
  text_fa: '',
  text_en: '',
  button_fa: '',
  button_en: '',
  link: '',
  art: 'plan',
  image_path: null,
  archived: false,
};

it('has a valid identity and shows on both home pages', () => {
  expect(manifest.id).toBe('banners');
  expect(manifest.slots?.['public.top']).toBeDefined();
  expect(manifest.slots?.['home.top']).toBeDefined();
});

it('shows each person their own banners and never an archived one', () => {
  const list: Banner[] = [
    banner,
    { ...banner, id: '2', audience: 'guests' },
    { ...banner, id: '3', audience: 'members' },
    { ...banner, id: '4', archived: true },
  ];
  expect(visibleBanners(list, false).map((b) => b.id)).toEqual(['1', '2']);
  expect(visibleBanners(list, true).map((b) => b.id)).toEqual(['1', '3']);
});

it('reads a swipe, a tap and a hold', () => {
  expect(releaseStep(-80, 200, false)).toBe(1);
  expect(releaseStep(80, 200, false)).toBe(-1);
  // Right-to-left pages mirror the direction.
  expect(releaseStep(80, 200, true)).toBe(1);
  expect(releaseStep(2, 120, true)).toBe(1);
  expect(releaseStep(2, 900, true)).toBe(0);
  expect(releaseStep(20, 120, false)).toBe(0);
  expect(wrap(-1, 3)).toBe(2);
  expect(wrap(3, 3)).toBe(0);
});

it('refuses a link that leaves the site', () => {
  const input: Record<string, unknown> = { ...banner };
  delete input.id;
  for (const link of ['https://example.com', '//evil.com', 'javascript:alert(1)'])
    expect(bannerInputSchema.safeParse({ ...input, link }).success).toBe(false);
  expect(bannerInputSchema.safeParse({ ...input, link: '/app/journal' }).success).toBe(true);
});
