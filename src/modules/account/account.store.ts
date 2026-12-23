import { useSyncExternalStore } from 'react';
import { reportError } from '@/core/errors/report';
import { getSession } from '@/core/session/store';
import { loadProfile } from './data/account.repository';
import { EMPTY_PROFILE } from './data/account.schemas';
import type { Profile } from './data/account.schemas';

export type ProfilePhase = 'idle' | 'loading' | 'ready' | 'failed';
export interface ProfileState {
  phase: ProfilePhase;
  profile: Profile;
  userId: string | null;
}

const initial = (): ProfileState => ({ phase: 'idle', profile: EMPTY_PROFILE, userId: null });
let state = initial();
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();
const publish = (next: Partial<ProfileState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

export const getProfileState = (): ProfileState => state;
export const useProfileState = (): ProfileState =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    getProfileState,
    getProfileState,
  );

export function resetProfile(): void {
  inflight = null;
  state = initial();
  listeners.forEach((l) => l());
}

/** Loads the signed-in person's profile once per sign-in; later calls share the result unless `force` is set. */
export function ensureProfile(force = false): Promise<void> {
  const session = getSession();
  if (session.status !== 'authenticated') return Promise.resolve();
  const me = session.user.id;
  if (state.userId !== me) resetProfile();
  if (!force && state.phase === 'ready') return Promise.resolve();
  if (inflight) return inflight;
  publish({ userId: me, phase: state.phase === 'ready' ? 'ready' : 'loading' });
  inflight = loadProfile(me)
    .then((profile) => {
      if (state.userId === me) publish({ phase: 'ready', profile });
    })
    .catch((error) => {
      reportError(error, { moduleId: 'account', code: 'PROFILE_LOAD_FAILED' });
      if (state.userId === me) publish({ phase: state.phase === 'ready' ? 'ready' : 'failed' });
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Called after a save that the server confirmed. */
export const setProfile = (profile: Profile): void => publish({ phase: 'ready', profile });
