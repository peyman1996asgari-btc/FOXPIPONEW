import type { Session } from '@supabase/supabase-js';
import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';
import type { Role } from '@/contracts/roles';

// The only file of this module that talks to Supabase (architecture 10.2).
function client() {
  const supabase = getSupabase();
  if (!supabase) throw new AppError('UNKNOWN', 'Supabase is not configured');
  return supabase;
}

async function guard<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw toAppError(error);
  }
}

export const signIn = (email: string, password: string): Promise<Session> =>
  guard(async () => {
    const { data, error } = await client().auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.session) throw new AppError('AUTH_REQUIRED');
    return data.session;
  });

/** The result is never shown: sign-up always continues to the "check your email" page, so an existing account is not revealed. */
export const signUp = (email: string, password: string, redirectTo: string): Promise<void> =>
  guard(async () => {
    const { error } = await client().auth.signUp({
      email,
      password,
      options: { emailRedirectTo: redirectTo },
    });
    if (error) throw error;
  });

export const resendSignupEmail = (email: string, redirectTo: string): Promise<void> =>
  guard(async () => {
    const { error } = await client().auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: redirectTo },
    });
    if (error) throw error;
  });

export const requestPasswordReset = (email: string, redirectTo: string): Promise<void> =>
  guard(async () => {
    const { error } = await client().auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
  });

export const updatePassword = (password: string): Promise<void> =>
  guard(async () => {
    const { error } = await client().auth.updateUser({ password });
    if (error) throw error;
  });

export const signOut = (): Promise<void> =>
  guard(async () => {
    const { error } = await client().auth.signOut();
    if (error) throw error;
  });

/** Roles are for showing the right menus only; the real boundary is RLS. A failed read gives no roles. */
export async function loadRoles(userId: string): Promise<Role[]> {
  try {
    const { data, error } = await client().from('user_roles').select('role').eq('user_id', userId);
    if (error || !data) return [];
    return data.map((r) => r.role).filter((r): r is 'admin' | 'owner' => r === 'admin' || r === 'owner');
  } catch {
    return [];
  }
}

export type AuthEvent =
  'INITIAL_SESSION' | 'SIGNED_IN' | 'SIGNED_OUT' | 'TOKEN_REFRESHED' | 'PASSWORD_RECOVERY' | 'USER_UPDATED';

/** Registers the one auth listener. Returns the stop function, or null when Supabase is not configured. */
export function subscribeToAuth(
  listener: (event: AuthEvent, session: Session | null) => void,
): (() => void) | null {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data } = supabase.auth.onAuthStateChange((event, session) => listener(event as AuthEvent, session));
  return () => data.subscription.unsubscribe();
}
