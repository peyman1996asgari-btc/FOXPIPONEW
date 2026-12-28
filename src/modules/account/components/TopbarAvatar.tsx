import { useEffect } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSession } from '@/core/session/store';
import { ensureProfile, useProfileState } from '../account.store';
import { Avatar } from './Avatar';
import styles from './account.module.css';

/** Top-bar avatar: opens the account page. Replaces the old disabled placeholder button. */
export default function TopbarAvatar() {
  const { t } = useTranslation('account');
  const session = useSession();
  const { profile } = useProfileState();
  useEffect(() => {
    void ensureProfile();
  }, [session.status]);
  if (session.status !== 'authenticated') return null;
  return (
    <Link
      to="/app/settings"
      className={styles.topLink}
      aria-label={t('openAccount')}
      title={t('openAccount')}
    >
      <Avatar profile={profile} size={36} fallbackText={session.user.email} />
    </Link>
  );
}
