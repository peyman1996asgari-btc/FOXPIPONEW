import { z } from 'zod';
import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';

// The only file of this module that talks to Supabase. Both functions check the Owner role again on the server.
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

const memberSchema = z.object({
  user_id: z.string(),
  display_name: z.string().nullable(),
  email_hint: z.string().nullable(),
  restricted: z.boolean(),
  restricted_at: z.string().nullable(),
  reason: z.string().nullable(),
});
export type TeamMember = z.infer<typeof memberSchema>;

export const REASON_MAX = 200;

export const listAdmins = (): Promise<TeamMember[]> =>
  guard(async () => {
    const { data, error } = await client().rpc('admin_team_list');
    if (error) throw error;
    return (Array.isArray(data) ? data : []).flatMap((r) => {
      const p = memberSchema.safeParse(r);
      return p.success ? [p.data] : [];
    });
  });

export const setRestricted = (target: string, restricted: boolean, note: string): Promise<void> =>
  guard(async () => {
    const { error } = await client().rpc('admin_team_set_restricted', {
      target,
      should_restrict: restricted,
      note: note.trim().slice(0, REASON_MAX) || null,
    });
    if (error) throw error;
  });

export const AREAS = ['articles', 'banners'] as const;
export type Area = (typeof AREAS)[number];

/** What the Owner has allowed, as "userId:area" keys. */
export const listPermissions = (): Promise<Set<string>> =>
  guard(async () => {
    const { data, error } = await client().from('admin_team_permissions').select('user_id,permission');
    if (error) throw error;
    const rows = z.array(z.object({ user_id: z.string(), permission: z.string() })).safeParse(data ?? []);
    return new Set(rows.success ? rows.data.map((r) => `${r.user_id}:${r.permission}`) : []);
  });

export const setPermission = (target: string, area: Area, allowed: boolean): Promise<void> =>
  guard(async () => {
    const { error } = await client().rpc('admin_team_set_permission', { target, area, allowed });
    if (error) throw error;
  });
