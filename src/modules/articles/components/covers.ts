import { contentUrl } from '@/core/api/content';
import agents from '../assets/ai-agents-safety.svg';
import voice from '../assets/ai-real-time-voice-video.svg';
import boj from '../assets/bank-of-japan-yen.svg';
import bitcoinBack from '../assets/bitcoin-back-above-50k.svg';
import bitcoinDrop from '../assets/bitcoin-drop.svg';
import banks from '../assets/central-banks-december.svg';
import gold from '../assets/gold-under-dollar-pressure.svg';

/** Art shipped with the app for the articles that have it. */
export const COVERS: Record<string, string> = {
  'bitcoin-drop': bitcoinDrop,
  'central-banks-december': banks,
  'bank-of-japan-yen': boj,
  'ai-real-time-voice-video': voice,
  'ai-agents-safety': agents,
  'gold-under-dollar-pressure': gold,
  'bitcoin-back-above-50k': bitcoinBack,
};

/** The uploaded picture when there is one, otherwise the built-in art of that article, if any. */
export const coverOf = (a: { slug: string; image_path: string | null }): string | null =>
  contentUrl(a.image_path) ?? COVERS[a.slug] ?? null;
