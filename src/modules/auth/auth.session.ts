import { useSyncExternalStore } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSession, writeSession } from '@/core/session/store';
import { loadRoles, subscribeToAuth } from './data/auth.repository';

// ---- Password recovery flag -------------------------------------------------------------------------------
// The reset page is allowed only after a recovery link. When the person arrives from the email, the address still
// carries type=recovery in its fragment at this moment, before Supabase removes it.
let recovery = typeof window !== 'undefined' && /[#&]type=recovery(?:&|$)/.test(window.location.hash);
const recoveryListeners = new Set<() => void>();

function setRecovery(next: boolean): void {
  if (recovery === next) return;
  recovery = next;
  recoveryListeners.forEach((l) => l());
}

export const isRecoveryActive = (): boolean => recovery;
export const clearRecovery = (): void => setRecovery(false);
export const useRecoveryActive = (): boolean =>
  useSyncExternalStore(
    (l) => {
      recoveryListeners.add(l);
      return () => {
        recoveryListeners.delete(l);
      };
    },
    isRecoveryActive,
    isRecoveryActive,
  );

// ---- Session sync -----------------------------------------------------------------------------------------
const sameRoles = (a: string[], b: string[]): boolean => [...a].sort().join() === [...b].sort().join();

/** Turns a Supabase session into the app session (user + roles). Idempotent: nothing is written when nothing changed. */
export async function applySession(session: Session | null): Promise<void> {
  if (!session) {
    if (getSession().status !== 'anonymous') writeSession({ status: 'anonymous' });
    return;
  }
  // One retry: without it a passing error at sign-in would hide the panel until the page is reloaded.
  const loaded = (await loadRoles(session.user.id)) ?? (await loadRoles(session.user.id));
  const current = getSession();
  const known =
    current.status === 'authenticated' && current.user.id === session.user.id ? current.roles : null;
  // A failed read (offline, busy server) must not throw an Owner or Admin out of their panel.
  const roles = loaded ?? known ?? [];
  if (
    current.status === 'authenticated' &&
    current.user.id === session.user.id &&
    sameRoles(current.roles, roles)
  )
    return;
  writeSession({
    status: 'authenticated',
    user: { id: session.user.id, email: session.user.email ?? '' },
    roles,
  });
}

/** Registers the single onAuthStateChange listener of the app (architecture 12.2). Returns the stop function. */
export function startAuthSync(): () => void {
  const stop = subscribeToAuth((event, session) => {
    if (event === 'PASSWORD_RECOVERY') setRecovery(true);
    if (event === 'SIGNED_OUT') setRecovery(false);
    const current = getSession();
    // A renewed token of the same person changes nothing in the app.
    if (
      event === 'TOKEN_REFRESHED' &&
      current.status === 'authenticated' &&
      current.user.id === session?.user.id
    )
      return;
    // Supabase advises not to call it again from inside this callback, so the work runs right after it.
    setTimeout(() => void applySession(event === 'SIGNED_OUT' ? null : session), 0);
  });
  if (!stop) {
    // Not configured: nobody can sign in, the app runs signed out.
    writeSession({ status: 'anonymous' });
    return () => undefined;
  }
  return stop;
}
