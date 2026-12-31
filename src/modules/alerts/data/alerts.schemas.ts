import { z } from 'zod';
import { SOUND_IDS } from '../lib/sounds';
import type { SoundId } from '../lib/sounds';

export const SEVERITIES = ['info', 'warning', 'critical'] as const;
export type Severity = (typeof SEVERITIES)[number];
export const severitySchema = z.enum(SEVERITIES);

export const localizedSchema = z.object({ fa: z.string(), en: z.string() });
export type LocalizedText = z.infer<typeof localizedSchema>;

export const alertRowSchema = z.object({
  id: z.string(),
  severity: severitySchema,
  message_key: z.string(),
  params: z.record(z.string(), z.union([z.string(), z.number()])).catch({}),
  created_at: z.string(),
  read_at: z.string().nullable(),
});
export type AlertRow = z.infer<typeof alertRowSchema>;

export const announcementRowSchema = z.object({
  id: z.string(),
  severity: severitySchema,
  title: localizedSchema,
  body: localizedSchema,
  starts_at: z.string(),
  expires_at: z.string().nullable(),
  archived_at: z.string().nullable(),
  created_at: z.string(),
});
export type AnnouncementRow = z.infer<typeof announcementRowSchema>;

export const SOUND_MODES = ['off', 'critical', 'all'] as const;
export type SoundMode = (typeof SOUND_MODES)[number];

/** Saved in profiles.preferences.alerts. Missing or broken values fall back to the conservative defaults: no sound, badge on. */
const soundId = z.enum(SOUND_IDS).optional().catch(undefined);
export const alertPrefsSchema = z.object({
  sound: z.enum(SOUND_MODES).catch('off'),
  badge: z.boolean().catch(true),
  /** The sound for every alert, and the ones that replace it for normal and for important alerts. */
  general: soundId,
  normal: soundId,
  important: soundId,
});
export type AlertPrefs = z.infer<typeof alertPrefsSchema>;
export const DEFAULT_ALERT_PREFS: AlertPrefs = { sound: 'off', badge: true };

/** Important means warning or critical. With nothing chosen, critical alerts keep their lower sound. */
export const soundFor = (prefs: AlertPrefs, severity: Severity): SoundId =>
  (severity === 'info' ? prefs.normal : prefs.important) ??
  prefs.general ??
  (severity === 'critical' ? 'deep' : 'chime');

export const parseAlertPrefs = (preferences: unknown): AlertPrefs => {
  const raw =
    typeof preferences === 'object' && preferences !== null
      ? (preferences as Record<string, unknown>).alerts
      : undefined;
  const parsed = alertPrefsSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : DEFAULT_ALERT_PREFS;
};

/** What a module may ask for with the `alert.requested` event, checked on the way in (the database checks again). */
const RESERVED_PARAMS = new Set([
  'ns',
  'lng',
  'lngs',
  'context',
  'defaultValue',
  'replace',
  'returnObjects',
  'joinArrays',
  'postProcess',
  'interpolation',
  'keySeparator',
  'nsSeparator',
  'fallbackLng',
  'ordinal',
]);
export const alertRequestSchema = z.object({
  messageKey: z.string().regex(/^[a-z0-9_.:-]{3,100}$/),
  params: z
    .record(
      z
        .string()
        .regex(/^[A-Za-z][A-Za-z0-9]{0,29}$/)
        .refine((k) => !RESERVED_PARAMS.has(k)),
      z.union([z.string().max(100), z.number().finite()]),
    )
    .refine((p) => Object.keys(p).length <= 10)
    .optional(),
  severity: severitySchema,
  sourceModule: z.string().regex(/^[a-z][a-z0-9-]{1,31}$/),
  dedupeKey: z.string().min(1).max(100).optional(),
});

/** Admin form for an announcement. Same limits as the database constraints. */
const text = (max: number) => z.string().trim().min(1).max(max);
export const announcementInputSchema = z
  .object({
    severity: severitySchema,
    titleFa: text(120),
    titleEn: text(120),
    bodyFa: text(500),
    bodyEn: text(500),
    startsAt: z.string().nullable(),
    expiresAt: z.string().nullable(),
  })
  .refine(
    (v) => !v.startsAt || !v.expiresAt || new Date(v.expiresAt).getTime() > new Date(v.startsAt).getTime(),
    { path: ['expiresAt'], message: 'period' },
  );
export type AnnouncementInput = z.infer<typeof announcementInputSchema>;
