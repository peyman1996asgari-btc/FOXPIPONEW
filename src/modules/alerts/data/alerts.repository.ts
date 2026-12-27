import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';
import { alertRowSchema, announcementRowSchema, parseAlertPrefs } from './alerts.schemas';
import type { AlertPrefs, AlertRow, AnnouncementInput, AnnouncementRow, Severity } from './alerts.schemas';

// The only file of this module that talks to Supabase.
function client() {
  const supabase = getSupabase();
  if (!supabase) throw new AppError('UNKNOWN', 'NOT_CONFIGURED');
  return supabase;
}

async function guard<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw toAppError(error);
  }
}

const rows = <T>(schema: { safeParse: (v: unknown) => { success: boolean; data?: T } }, data: unknown): T[] =>
  (Array.isArray(data) ? data : []).flatMap((r) => {
    const p = schema.safeParse(r);
    return p.success ? [p.data as T] : [];
  });

export const listAlerts = (limit = 50): Promise<AlertRow[]> =>
  guard(async () => {
    const { data, error } = await client()
      .from('system_alerts')
      .select('id,severity,message_key,params,created_at,read_at')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return rows(alertRowSchema, data);
  });

export const insertAlert = (a: {
  moduleId: string;
  severity: Severity;
  messageKey: string;
  params: Record<string, string | number>;
  dedupeKey?: string;
}): Promise<void> =>
  guard(async () => {
    const record = {
      module_id: a.moduleId,
      severity: a.severity,
      message_key: a.messageKey,
      params: a.params,
      dedupe_key: a.dedupeKey ?? null,
    };
    // With a dedupe key the same alert is stored once per person; without one every request is a new alert.
    const query = a.dedupeKey
      ? client()
          .from('system_alerts')
          .upsert(record, { onConflict: 'user_id,dedupe_key', ignoreDuplicates: true })
      : client().from('system_alerts').insert(record);
    const { error } = await query;
    if (error) throw error;
  });

export const markAlertsRead = (ids: string[]): Promise<void> =>
  guard(async () => {
    if (ids.length === 0) return;
    const { error } = await client()
      .from('system_alerts')
      .update({ read_at: new Date().toISOString() })
      .in('id', ids)
      .is('read_at', null);
    if (error) throw error;
  });

/** Announcements the signed-in person can see (RLS: live ones for everyone, all for admins). */
export const listAnnouncements = (limit = 50): Promise<AnnouncementRow[]> =>
  guard(async () => {
    const { data, error } = await client()
      .from('alerts_announcements')
      .select('id,severity,title,body,starts_at,expires_at,archived_at,created_at')
      .order('starts_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return rows(announcementRowSchema, data);
  });

export const listReadAnnouncementIds = (): Promise<string[]> =>
  guard(async () => {
    const { data, error } = await client().from('alerts_announcement_reads').select('announcement_id');
    if (error) throw error;
    return (Array.isArray(data) ? data : []).map((r) =>
      String((r as { announcement_id: unknown }).announcement_id),
    );
  });

export const markAnnouncementsRead = (ids: string[]): Promise<void> =>
  guard(async () => {
    if (ids.length === 0) return;
    const { error } = await client()
      .from('alerts_announcement_reads')
      .upsert(
        ids.map((announcement_id) => ({ announcement_id })),
        { onConflict: 'user_id,announcement_id', ignoreDuplicates: true },
      );
    if (error) throw error;
  });

const toColumns = (v: AnnouncementInput) => ({
  severity: v.severity,
  title: { fa: v.titleFa, en: v.titleEn },
  body: { fa: v.bodyFa, en: v.bodyEn },
  ...(v.startsAt ? { starts_at: v.startsAt } : {}),
  expires_at: v.expiresAt,
});

export const createAnnouncement = (v: AnnouncementInput): Promise<void> =>
  guard(async () => {
    const { error } = await client().from('alerts_announcements').insert(toColumns(v));
    if (error) throw error;
  });

export const updateAnnouncement = (id: string, v: AnnouncementInput): Promise<void> =>
  guard(async () => {
    const { data, error } = await client()
      .from('alerts_announcements')
      .update(toColumns(v))
      .eq('id', id)
      .select('id');
    if (error) throw error;
    // RLS hides a row the person may not change: zero rows means it did not happen.
    if (!data || data.length === 0) throw new AppError('FORBIDDEN');
  });

export const setAnnouncementArchived = (id: string, archived: boolean): Promise<void> =>
  guard(async () => {
    const { data, error } = await client()
      .from('alerts_announcements')
      .update({ archived_at: archived ? new Date().toISOString() : null })
      .eq('id', id)
      .select('id');
    if (error) throw error;
    if (!data || data.length === 0) throw new AppError('FORBIDDEN');
  });

export const loadAlertPrefs = (userId: string): Promise<AlertPrefs> =>
  guard(async () => {
    const { data, error } = await client()
      .from('profiles')
      .select('preferences')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    return parseAlertPrefs((data as { preferences?: unknown } | null)?.preferences);
  });

export const saveAlertPrefs = (prefs: AlertPrefs): Promise<void> =>
  guard(async () => {
    const { error } = await client().rpc('set_preference', { pref_key: 'alerts', pref_value: prefs });
    if (error) throw error;
  });
