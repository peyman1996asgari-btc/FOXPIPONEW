import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { authStorage } from './authStorage';

// Rule R4: this is the only file that calls createClient. The URL and the anon key are public by design; security is RLS.
let client: SupabaseClient | null | undefined;

const url = (): string | undefined => import.meta.env.VITE_SUPABASE_URL || undefined;
const anonKey = (): string | undefined => import.meta.env.VITE_SUPABASE_ANON_KEY || undefined;

export const isSupabaseConfigured = (): boolean => Boolean(url() && anonKey());

/** The shared client, or null when the project URL and key are not set (the app then runs signed out). */
export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  client = isSupabaseConfigured()
    ? createClient(url()!, anonKey()!, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          storage: authStorage,
        },
      })
    : null;
  return client;
}

/** Test helper: replaces the client (null = not configured). */
export function setSupabaseForTests(next: SupabaseClient | null | undefined): void {
  client = next;
}

export interface AuthProviders {
  google: boolean;
}

let providers: Promise<AuthProviders> | null = null;

/** Which sign-in providers the Supabase project has switched on (public endpoint /auth/v1/settings, the same one the official client uses). A failure means "none", and is retried next time. */
export function fetchAuthProviders(): Promise<AuthProviders> {
  if (!isSupabaseConfigured()) return Promise.resolve({ google: false });
  providers ??= (async () => {
    const res = await fetch(`${url()!.replace(/\/$/, '')}/auth/v1/settings`, {
      headers: { apikey: anonKey()! },
    });
    if (!res.ok) throw new Error(`settings ${res.status}`);
    const body = (await res.json()) as { external?: { google?: unknown } };
    return { google: body.external?.google === true };
  })().catch(() => {
    providers = null;
    return { google: false };
  });
  return providers;
}

export const resetAuthProvidersForTests = (): void => {
  providers = null;
};
