import { z } from 'zod';

// What the admins choose for the home page and the session designs (site_settings.config).
export const TOOL_IDS = ['calculator', 'journal', 'paper', 'sessions', 'prices', 'articles'] as const;
export type ToolId = (typeof TOOL_IDS)[number];

export const PUBLIC_BOARDS = ['market', 'day', 'prices'] as const;
export type PublicBoard = (typeof PUBLIC_BOARDS)[number];

export const CLOCK_STYLES = ['classic', 'orbit', 'watch', 'radar', 'digital'] as const;
export type ClockDesign = (typeof CLOCK_STYLES)[number];
export const TIMELINE_STYLES = ['bands', 'blocks', 'heat', 'list'] as const;
export type TimelineDesign = (typeof TIMELINE_STYLES)[number];

/** Where the article row is shown: the public home, the dashboard, the other public pages, the other app pages. */
export const ARTICLE_PLACES = ['home', 'dashboard', 'public', 'app'] as const;
export type ArticlePlace = (typeof ARTICLE_PLACES)[number];

/** Video clips shipped with the app (public/fox). Anything else is a file the admins uploaded. */
export const CLIP_IDS = ['journal', 'education', 'analysis', 'mission'] as const;
export type ClipId = (typeof CLIP_IDS)[number];

/** Entries of the quick access row that are not modules. */
export const EXTRA_CUBES = ['calendar', 'contact'] as const;

export const TONES = ['blue', 'green', 'gold', 'coral', 'violet', 'cyan'] as const;
export type Tone = (typeof TONES)[number];
export const MENU_LOOKS = ['gradient', 'gloss', 'glass', 'flat'] as const;
export type MenuLook = (typeof MENU_LOOKS)[number];
export const QUICK_SPEEDS = ['still', 'slow', 'normal', 'fast'] as const;

/** A file in the storage bucket "site" (the database accepts no other names). */
export const UPLOAD_PATH = /^(icons|videos)\/[0-9a-f]{32}\.(png|webp|mp4|webm)$/;
const media = z
  .string()
  .max(60)
  .refine((v) => v === '' || /^(clip|lib):[a-zA-Z-]{1,24}$/.test(v) || UPLOAD_PATH.test(v))
  .catch('');
const mediaMap = z.record(z.string().max(40), media).catch({});

const title = z.string().trim().max(40);
const names = z.object({ fa: title.catch(''), en: title.catch('') });

const enabled = <T extends string>(all: readonly [T, ...T[]] | readonly T[]) =>
  z
    .array(z.string())
    .catch([...all])
    .transform((list) => {
      const known = all.filter((id) => list.includes(id));
      // At least one design is always available.
      return known.length ? known : [all[0]!];
    });

export const configSchema = z.object({
  tools: z.partialRecord(z.enum(TOOL_IDS), names).catch({}),
  boards: z
    .object({
      market: z.boolean().catch(true),
      day: z.boolean().catch(true),
      prices: z.boolean().catch(false),
    })
    .catch({ market: true, day: true, prices: false }),
  clocks: enabled(CLOCK_STYLES),
  timelines: enabled(TIMELINE_STYLES),
  clock: z.enum(CLOCK_STYLES).catch('classic'),
  timeline: z.enum(TIMELINE_STYLES).catch('bands'),
  articlesOn: z.array(z.enum(ARTICLE_PLACES)).catch(['home', 'dashboard']),
  /** Picture of the public hero: '' is the logo. */
  hero: media,
  /** Clip of each tool card. A missing entry means the shipped default. */
  toolVideos: z.partialRecord(z.enum(TOOL_IDS), media).catch({}),
  /** Icons by menu entry (module id) or extra cube. */
  icons: mediaMap,
  tones: z.record(z.string().max(40), z.enum(TONES)).catch({}),
  socialIcons: z.partialRecord(z.enum(['telegram', 'instagram', 'youtube', 'discord', 'x']), media).catch({}),
  menuLook: z.enum(MENU_LOOKS).catch('gradient'),
  quick: z
    .object({
      speed: z.enum(QUICK_SPEEDS).catch('normal'),
      reverse: z.boolean().catch(false),
      spin: z.boolean().catch(true),
      videos: z.boolean().catch(true),
    })
    .catch({ speed: 'normal', reverse: false, spin: true, videos: true }),
});
export type SiteConfig = z.infer<typeof configSchema>;

export const DEFAULT_CONFIG: SiteConfig = configSchema.parse({
  tools: {},
  boards: {},
  clocks: [...CLOCK_STYLES],
  timelines: [...TIMELINE_STYLES],
  quick: {},
});

export const parseConfig = (raw: unknown): SiteConfig => {
  const parsed = configSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : DEFAULT_CONFIG;
};

/** The design to draw: the person's choice while the admins still offer it, otherwise the admins' default. */
export function pickDesign<T extends string>(mine: T | null, fallback: T, offered: readonly T[]): T {
  if (mine && offered.includes(mine)) return mine;
  return offered.includes(fallback) ? fallback : offered[0]!;
}

export const SOCIAL_PLATFORMS = ['telegram', 'instagram', 'youtube', 'discord', 'x'] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];
export interface SocialLink {
  platform: SocialPlatform;
  url: string;
  visible: boolean;
}
