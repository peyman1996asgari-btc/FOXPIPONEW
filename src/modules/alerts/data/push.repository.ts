import { z } from 'zod';
import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';
import type { DeviceSubscription } from '@/shared/pwa/push';

// Push notifications: the admins' switches, this person's devices and the sender function.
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

const settingsSchema = z.object({
  enabled: z.boolean(),
  news: z.boolean(),
  trades: z.boolean(),
  announcements: z.boolean(),
  news_minutes: z.coerce.number(),
  public_key: z.string(),
});
export type PushSettings = z.infer<typeof settingsSchema>;

export const KINDS = ['news', 'trades', 'announcements'] as const;
export type PushKind = (typeof KINDS)[number];
const deviceSchema = z.object({ news: z.boolean(), trades: z.boolean(), announcements: z.boolean() });
export type DeviceChoice = z.infer<typeof deviceSchema>;

export const readPushSettings = (): Promise<PushSettings> =>
  guard(async () => {
    const { data, error } = await client()
      .from('push_settings')
      .select('enabled,news,trades,announcements,news_minutes,public_key')
      .maybeSingle();
    if (error) throw error;
    const parsed = settingsSchema.safeParse(data);
    if (!parsed.success) throw new AppError('UNKNOWN', 'INVALID_RESPONSE');
    return parsed.data;
  });

export const savePushSettings = (next: Omit<PushSettings, 'public_key'>): Promise<void> =>
  guard(async () => {
    const { enabled, news, trades, announcements, news_minutes } = next;
    const { data, error } = await client()
      .from('push_settings')
      .update({ enabled, news, trades, announcements, news_minutes, updated_at: new Date().toISOString() })
      .eq('id', true)
      .select('id');
    if (error) throw error;
    if (!data?.length) throw new AppError('FORBIDDEN');
  });

/** What this device receives, or null when the database does not know it (any more). */
export const readDevice = (endpoint: string): Promise<DeviceChoice | null> =>
  guard(async () => {
    const { data, error } = await client()
      .from('push_subscriptions')
      .select('news,trades,announcements')
      .eq('endpoint', endpoint)
      .maybeSingle();
    if (error) throw error;
    const parsed = deviceSchema.safeParse(data);
    return parsed.success ? parsed.data : null;
  });

export const addDevice = (device: DeviceSubscription, lang: 'fa' | 'en'): Promise<void> =>
  guard(async () => {
    const { error } = await client().rpc('push_subscribe', {
      p_endpoint: device.endpoint,
      p_p256dh: device.p256dh,
      p_auth: device.auth,
      p_lang: lang,
    });
    if (error) throw error;
  });

export const saveDevice = (endpoint: string, choice: DeviceChoice): Promise<void> =>
  guard(async () => {
    const { error } = await client().from('push_subscriptions').update(choice).eq('endpoint', endpoint);
    if (error) throw error;
  });

export const removeDevice = (endpoint: string): Promise<void> =>
  guard(async () => {
    const { error } = await client().from('push_subscriptions').delete().eq('endpoint', endpoint);
    if (error) throw error;
  });

/** "setup" (admins) creates the keys once; "test" sends a notification to one's own devices. */
export const callSender = (action: 'setup' | 'test'): Promise<void> =>
  guard(async () => {
    const { error } = await client().functions.invoke('push-send', { body: { action } });
    if (error) throw error;
  });
