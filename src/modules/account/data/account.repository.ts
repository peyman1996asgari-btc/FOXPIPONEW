import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';
import { toProfile } from './account.schemas';
import type { Profile } from './account.schemas';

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

const COLUMNS = 'display_name,first_name,last_name,avatar_type,avatar_preset,avatar_path';
const BUCKET = 'avatars';

export const loadProfile = (userId: string): Promise<Profile> =>
  guard(async () => {
    const { data, error } = await client().from('profiles').select(COLUMNS).eq('id', userId).maybeSingle();
    if (error) throw error;
    return toProfile(data);
  });

export interface ProfilePatch {
  display_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  avatar_type?: 'preset' | 'upload' | null;
  avatar_preset?: string | null;
  avatar_path?: string | null;
}

/** Saves and returns what the database now holds. Zero changed rows (RLS or a missing profile) is FORBIDDEN, so "saved" is never shown without proof. */
export const saveProfile = (userId: string, patch: ProfilePatch): Promise<Profile> =>
  guard(async () => {
    const { data, error } = await client().from('profiles').update(patch).eq('id', userId).select(COLUMNS);
    if (error) throw error;
    if (!Array.isArray(data) || data.length === 0) throw new AppError('FORBIDDEN');
    return toProfile(data[0]);
  });

export const uploadAvatarObject = (path: string, blob: Blob): Promise<void> =>
  guard(async () => {
    const { error } = await client().storage.from(BUCKET).upload(path, blob, {
      contentType: blob.type,
      cacheControl: '3600',
      upsert: false,
    });
    if (error) throw error;
  });

/** Best effort: a leftover object is harmless (private, own folder), so a failure here never blocks the person. */
export async function removeAvatarObject(path: string): Promise<void> {
  try {
    await client().storage.from(BUCKET).remove([path]);
  } catch {
    // ignore
  }
}

export const signedAvatarUrl = (path: string, seconds = 3600): Promise<string> =>
  guard(async () => {
    const { data, error } = await client().storage.from(BUCKET).createSignedUrl(path, seconds);
    if (error || !data?.signedUrl) throw error ?? new AppError('NOT_FOUND');
    return data.signedUrl;
  });

export interface AccountInfo {
  email: string;
  emailConfirmed: boolean;
  providers: string[];
}

export const loadAccountInfo = (): Promise<AccountInfo> =>
  guard(async () => {
    const { data, error } = await client().auth.getUser();
    if (error) throw error;
    const u = data.user;
    if (!u) throw new AppError('AUTH_REQUIRED');
    const providers = (u.identities ?? []).map((i) => i.provider);
    return { email: u.email ?? '', emailConfirmed: Boolean(u.email_confirmed_at), providers };
  });

export const changePassword = (password: string, nonce?: string): Promise<void> =>
  guard(async () => {
    const { error } = await client().auth.updateUser(nonce ? { password, nonce } : { password });
    if (error) throw error;
  });

/** Sends a one-time code to the person's email (needed when Supabase asks for recent sign-in before a password change). */
export const requestReauthentication = (): Promise<void> =>
  guard(async () => {
    const { error } = await client().auth.reauthenticate();
    if (error) throw error;
  });

/** Which of these foxes somebody else already holds. */
export const takenFoxes = (candidates: string[]): Promise<string[]> =>
  guard(async () => {
    const { data, error } = await client().rpc('account_taken_foxes', { candidates });
    if (error) throw error;
    return Array.isArray(data) ? data.filter((x): x is string => typeof x === 'string') : [];
  });
