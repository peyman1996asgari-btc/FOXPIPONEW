import { contentUrl } from '@/core/api/content';
import markets from '../assets/markets.svg';
import plan from '../assets/plan.svg';
import protect from '../assets/protect.svg';
import review from '../assets/review.svg';
import type { Banner } from '../data/banners.repository';

const ART = { plan, protect, review, markets };

/** The uploaded picture when there is one, otherwise the chosen built-in art. */
export const bannerImage = (b: Pick<Banner, 'art' | 'image_path'>): string =>
  contentUrl(b.image_path) ?? ART[b.art];
