import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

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
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      })
    : null;
  return client;
}

/** Test helper: replaces the client (null = not configured). */
export function setSupabaseForTests(next: SupabaseClient | null | undefined): void {
  client = next;
}
