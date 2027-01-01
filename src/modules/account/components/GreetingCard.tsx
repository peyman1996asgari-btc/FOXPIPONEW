import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSession } from '@/core/session/store';
import { IconButton } from '@/shared/ui';
import { ensureProfile, useProfileState } from '../account.store';
import styles from './account.module.css';

export const GREETING_MS = 10_000;
const KEY = 'greeted.foxpipo';

const greeted = (userId: string): boolean => {
  try {
    return sessionStorage.getItem(KEY) === userId;
  } catch {
    return false;
  }
};
const remember = (userId: string) => {
  try {
    sessionStorage.setItem(KEY, userId);
  } catch {
    /* It may then greet again later in this visit. */
  }
};

/**
 * A short welcome floating over the dashboard (slot home.top). It comes once per visit and leaves by itself
 * after ten seconds.
 */
export default function GreetingCard() {
  const { t } = useTranslation('account');
  const common = useTranslation('common').t;
  const session = useSession();
  const { phase, profile } = useProfileState();
  const userId = session.status === 'authenticated' ? session.user.id : null;
  const [gone, setGone] = useState(() => (userId ? greeted(userId) : false));
  useEffect(() => {
    void ensureProfile();
  }, [session.status]);
  // Wait for the name, so the greeting does not change while it is on screen.
  const ready = phase === 'ready' || phase === 'failed';
  const show = Boolean(userId) && ready && !gone;

  useEffect(() => {
    if (!show || !userId) return;
    const timer = setTimeout(() => {
      remember(userId);
      setGone(true);
    }, GREETING_MS);
    return () => clearTimeout(timer);
  }, [show, userId]);

  if (!show || !userId) return null;
  const name = profile.displayName || profile.firstName;
  return (
    <div className={styles.greeting} role="status">
      <p>{name ? t('greeting.named', { name }) : t('greeting.plain')}</p>
      <IconButton
        label={common('actions.close')}
        icon="close"
        onClick={() => {
          remember(userId);
          setGone(true);
        }}
      />
      <span className={styles.greetingTime} aria-hidden="true" />
    </div>
  );
}
