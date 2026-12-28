import type { Banner } from '../data/banners.repository';

export const ROTATE_MS = 10_000;
const SWIPE_PX = 40;
const HOLD_MS = 350;

/** What this person is shown. Content managers receive every row from the database, so the filter repeats here. */
export const visibleBanners = (banners: Banner[], signedIn: boolean): Banner[] =>
  banners.filter(
    (b) => !b.archived && (b.audience === 'all' || b.audience === (signedIn ? 'members' : 'guests')),
  );

/**
 * What releasing a finger or the mouse means: a swipe moves with the finger (mirrored in right-to-left pages),
 * a short tap shows the next banner, and a long press only held the current one.
 */
export function releaseStep(dx: number, heldMs: number, rtl: boolean): -1 | 0 | 1 {
  if (Math.abs(dx) >= SWIPE_PX) return dx < 0 !== rtl ? 1 : -1;
  return Math.abs(dx) < 8 && heldMs < HOLD_MS ? 1 : 0;
}

export const wrap = (index: number, count: number): number => (count ? ((index % count) + count) % count : 0);
