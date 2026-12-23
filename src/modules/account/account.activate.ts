import { bus } from '@/core/events/bus';
import { ensureProfile, resetProfile } from './account.store';

/** Loads the profile when a person signs in and forgets it on sign-out, so the top bar and the dashboard can show the avatar and name. */
export function startAccount(): () => void {
  return bus.on('session.changed', ({ userId }) => {
    if (userId === null) resetProfile();
    else void ensureProfile();
  });
}
