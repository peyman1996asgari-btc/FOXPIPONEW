/** Turns the references kept in the site settings (clip:…, lib:…, an uploaded path) into something to draw. */
import { siteMediaUrl } from '@/core/api/siteMedia';
import { CLIPS, clipUrl } from '@/shared/media/clips';
import { isIconName } from '@/shared/icons';
import type { IconName } from '@/shared/icons';
import { CLIP_IDS } from './config';
import type { ClipId, SiteConfig, ToolId } from './config';

export interface Clip {
  src: string;
  green: boolean | 'auto';
  poster?: string;
}

export function resolveClip(ref: string | undefined): Clip | null {
  if (!ref) return null;
  if (ref.startsWith('clip:')) {
    const id = ref.slice(5) as ClipId;
    if (!CLIP_IDS.includes(id)) return null;
    const clip = CLIPS[id];
    return {
      src: clipUrl(clip.file),
      green: clip.green,
      poster: 'poster' in clip ? clipUrl(clip.poster) : undefined,
    };
  }
  const url = siteMediaUrl(ref);
  return url ? { src: url, green: 'auto' } : null;
}

/** The clips the app starts with; the admins can change or remove each. */
export const DEFAULT_TOOL_VIDEOS: Partial<Record<ToolId, string>> = {
  calculator: 'clip:analysis',
  journal: 'clip:journal',
  articles: 'clip:education',
};

export const toolVideo = (config: SiteConfig, id: ToolId): string =>
  config.toolVideos[id] ?? DEFAULT_TOOL_VIDEOS[id] ?? '';

export interface IconChoice {
  name?: IconName;
  image?: string;
}

/** The admins' icon for an entry, or nothing when they left the module's own. */
export function iconChoice(config: SiteConfig, key: string): IconChoice {
  const ref = config.icons[key];
  if (!ref) return {};
  if (ref.startsWith('lib:')) {
    const name = ref.slice(4);
    return isIconName(name) ? { name } : {};
  }
  return { image: siteMediaUrl(ref) ?? undefined };
}
