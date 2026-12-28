import { useEffect } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSession } from '@/core/session/store';
import { Button, ErrorState, Skeleton, WidgetCard } from '@/shared/ui';
import { ensureProfile, useProfileState } from '../account.store';
import { Avatar } from '../components/Avatar';
import styles from '../components/account.module.css';

/** Dashboard widget account.summary: who is signed in, with a link to the account page. */
export default function AccountSummaryWidget() {
  const { t } = useTranslation('account');
  const session = useSession();
  const { phase, profile } = useProfileState();
  useEffect(() => {
    void ensureProfile();
  }, []);
  const email = session.status === 'authenticated' ? session.user.email : '';
  const name = profile.displayName || [profile.firstName, profile.lastName].filter(Boolean).join(' ');
  return (
    <WidgetCard title={t('widget.title')} size="sm">
      {phase === 'failed' ? (
        <ErrorState
          title={t('loadFailed')}
          retryLabel={t('retry')}
          onRetry={() => void ensureProfile(true)}
        />
      ) : phase === 'ready' ? (
        <div className={styles.stack}>
          <div className={styles.summary}>
            <Avatar profile={profile} size={56} fallbackText={email} />
            <div className={styles.summaryText}>
              <strong className={styles.truncate}>{name || t('widget.noName')}</strong>
              <span className={`${styles.note} ${styles.truncate}`} dir="ltr">
                {email}
              </span>
            </div>
          </div>
          <Link to="/app/settings">
            <Button variant="secondary">{t('widget.open')}</Button>
          </Link>
        </div>
      ) : (
        <Skeleton width="70%" />
      )}
    </WidgetCard>
  );
}
