import type { Session } from '@supabase/supabase-js';
import { AppError, toAppError } from '@/core/api/errors';
import { getSupabase } from '@/core/api/supabase';
import type { Role } from '@/contracts/roles';

// The only file of this module that talks to Supabase (architecture 10.2).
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

/** Only sent when the bot check is on; Supabase checks it on the server. */
const withCaptcha = (captchaToken?: string) => (captchaToken ? { captchaToken } : {});

export const signIn = (email: string, password: string, captchaToken?: string): Promise<Session> =>
  guard(async () => {
    const { data, error } = await client().auth.signInWithPassword({
      email,
      password,
      ...(captchaToken ? { options: { captchaToken } } : {}),
    });
    if (error) throw error;
    if (!data.session) throw new AppError('AUTH_REQUIRED');
    return data.session;
  });

/** The result is never shown: sign-up always continues to the "check your email" page, so an existing account is not revealed. */
export const signUp = (
  email: string,
  password: string,
  redirectTo: string,
  captchaToken?: string,
): Promise<void> =>
  guard(async () => {
    const { error } = await client().auth.signUp({
      email,
      password,
      options: { emailRedirectTo: redirectTo, ...withCaptcha(captchaToken) },
    });
    if (error) throw error;
  });

export const resendSignupEmail = (email: string, redirectTo: string, captchaToken?: string): Promise<void> =>
  guard(async () => {
    const { error } = await client().auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: redirectTo, ...withCaptcha(captchaToken) },
    });
    if (error) throw error;
  });

export const requestPasswordReset = (
  email: string,
  redirectTo: string,
  captchaToken?: string,
): Promise<void> =>
  guard(async () => {
    const { error } = await client().auth.resetPasswordForEmail(email, {
      redirectTo,
      ...withCaptcha(captchaToken),
    });
    if (error) throw error;
  });

/** Starts the Google sign-in. The browser leaves for Google and comes back to `redirectTo`; the session is then picked up by the auth listener. */
export const signInWithGoogle = (redirectTo: string): Promise<void> =>
  guard(async () => {
    const { error } = await client().auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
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
/** The person's roles, or null when they could not be read. */
export async function loadRoles(userId: string): Promise<Role[] | null> {
  let roles: Role[];
  try {
    const { data, error } = await client().from('user_roles').select('role').eq('user_id', userId);
    if (error || !data) return null;
    roles = data.map((r) => r.role).filter((r): r is 'admin' | 'owner' => r === 'admin' || r === 'owner');
  } catch {
    return null;
  }
  // An admin the Owner has restricted keeps the account but not the admin menus. The database enforces it too (has_role).
  // This read is separate on purpose: if it fails the person simply keeps the menus, and the server still refuses every admin write.
  if (roles.includes('admin') && !roles.includes('owner')) {
    try {
      const { data, error } = await client()
        .from('admin_team_restrictions')
        .select('user_id')
        .eq('user_id', userId);
      if (!error && Array.isArray(data) && data.length > 0) return roles.filter((r) => r !== 'admin');
    } catch {
      // keep the roles
    }
  }
  return roles;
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
