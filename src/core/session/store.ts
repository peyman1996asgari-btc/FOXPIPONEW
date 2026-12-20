import { useSyncExternalStore } from 'react';
import type { Role } from '@/contracts/roles';
import { bus } from '@/core/events/bus';

export type SessionState =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; user: { id: string; email: string }; roles: Role[] };

/** Used only by tests (resetSessionForTests). */
const MOCK_USER: SessionState = {
  status: 'authenticated',
  user: { id: 'mock-user', email: 'mock@foxpipo.local' },
  roles: [],
};

// The app starts "loading" until the auth module reports the real Supabase session.
let state: SessionState = { status: 'loading' };
const listeners = new Set<() => void>();

export const getSession = (): SessionState => state;

/** Only the auth module (M5) and tests may call this. Everything else reads through useSession(). */
export function writeSession(next: SessionState): void {
  state = next;
  listeners.forEach((l) => l());
  bus.emit('session.changed', { userId: next.status === 'authenticated' ? next.user.id : null });
}

export const resetSessionForTests = (): void => {
  state = MOCK_USER;
  listeners.forEach((l) => l());
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useSession = (): SessionState => useSyncExternalStore(subscribe, getSession, getSession);

/** Roles that matter for access. "user" is implicit, so an anonymous or loading session has none. */
export const rolesOf = (session: SessionState): Role[] =>
  session.status === 'authenticated' ? session.roles : [];

/** Whether the session satisfies a required role. null means public. admin is also satisfied by owner. */
export function hasRole(session: SessionState, required: Role | null): boolean {
  if (required === null) return true;
  if (session.status !== 'authenticated') return false;
  if (required === 'user') return true;
  if (required === 'admin') return session.roles.includes('admin') || session.roles.includes('owner');
  return session.roles.includes('owner');
}
