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
    .object({ market: z.boolean().catch(true), day: z.boolean().catch(true), prices: z.boolean().catch(false) })
    .catch({ market: true, day: true, prices: false }),
  clocks: enabled(CLOCK_STYLES),
  timelines: enabled(TIMELINE_STYLES),
  clock: z.enum(CLOCK_STYLES).catch('classic'),
  timeline: z.enum(TIMELINE_STYLES).catch('bands'),
});
export type SiteConfig = z.infer<typeof configSchema>;

export const DEFAULT_CONFIG: SiteConfig = configSchema.parse({
  tools: {},
  boards: {},
  clocks: [...CLOCK_STYLES],
  timelines: [...TIMELINE_STYLES],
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
