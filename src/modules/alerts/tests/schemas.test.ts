import { describe, expect, test } from 'vitest';
import {
  DEFAULT_ALERT_PREFS,
  alertRequestSchema,
  announcementInputSchema,
  parseAlertPrefs,
} from '../data/alerts.schemas';

describe('alert preferences', () => {
  test('defaults are conservative: no sound, badge on', () => {
    expect(parseAlertPrefs(undefined)).toEqual(DEFAULT_ALERT_PREFS);
    expect(parseAlertPrefs({})).toEqual({ sound: 'off', badge: true });
    expect(DEFAULT_ALERT_PREFS.sound).toBe('off');
  });
  test('broken values fall back one by one', () => {
    expect(parseAlertPrefs({ alerts: { sound: 'loud', badge: 'yes' } })).toEqual({
      sound: 'off',
      badge: true,
    });
    expect(parseAlertPrefs({ alerts: { sound: 'critical', badge: false } })).toEqual({
      sound: 'critical',
      badge: false,
    });
    expect(parseAlertPrefs('nonsense')).toEqual(DEFAULT_ALERT_PREFS);
  });
});

describe('alert.requested input', () => {
  const ok = { messageKey: 'journal:reminder', severity: 'info', sourceModule: 'journal' } as const;
  test('accepts a valid request', () => {
    expect(
      alertRequestSchema.safeParse({ ...ok, params: { n: 3, name: 'x' }, dedupeKey: 'a:1' }).success,
    ).toBe(true);
  });
  test('rejects keys the database would reject, html-like params and reserved i18n options', () => {
    expect(alertRequestSchema.safeParse({ ...ok, messageKey: 'Bad Key' }).success).toBe(false);
    expect(alertRequestSchema.safeParse({ ...ok, messageKey: 'x' }).success).toBe(false);
    expect(alertRequestSchema.safeParse({ ...ok, params: { ns: 'common' } }).success).toBe(false);
    expect(alertRequestSchema.safeParse({ ...ok, params: { 'a b': 1 } }).success).toBe(false);
    expect(alertRequestSchema.safeParse({ ...ok, params: { v: 'x'.repeat(101) } }).success).toBe(false);
    expect(alertRequestSchema.safeParse({ ...ok, severity: 'urgent' }).success).toBe(false);
  });
});

describe('announcement form', () => {
  const base = {
    severity: 'info',
    titleFa: 'عنوان',
    titleEn: 'Title',
    bodyFa: 'متن',
    bodyEn: 'Body',
    startsAt: null,
    expiresAt: null,
  };
  test('valid and limits', () => {
    expect(announcementInputSchema.safeParse(base).success).toBe(true);
    expect(announcementInputSchema.safeParse({ ...base, titleEn: ' ' }).success).toBe(false);
    expect(announcementInputSchema.safeParse({ ...base, titleFa: 'x'.repeat(121) }).success).toBe(false);
    expect(announcementInputSchema.safeParse({ ...base, bodyEn: 'x'.repeat(501) }).success).toBe(false);
  });
  test('the end must be after the start', () => {
    const r = announcementInputSchema.safeParse({
      ...base,
      startsAt: '2026-12-21T10:00:00Z',
      expiresAt: '2026-12-21T09:00:00Z',
    });
    expect(r.success).toBe(false);
  });
});
