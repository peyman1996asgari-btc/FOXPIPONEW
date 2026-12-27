import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSession } from '@/core/session/store';
import { WidgetCard } from '@/shared/ui';
import { ensureProfile, useProfileState } from '../account.store';
import styles from './account.module.css';

/** Greeting at the top of the dashboard (slot home.top). Shows the display name once the profile is loaded. */
export default function GreetingCard() {
  const { t } = useTranslation('account');
  const session = useSession();
  const { phase, profile } = useProfileState();
  useEffect(() => {
    void ensureProfile();
  }, [session.status]);
  const name = profile.displayName || profile.firstName;
  return (
    <div className={styles.greeting}>
      <WidgetCard
        title={phase === 'ready' && name ? t('greeting.named', { name }) : t('greeting.plain')}
        size="lg"
      >
        <p className={styles.note}>{t('greeting.text')}</p>
      </WidgetCard>
    </div>
  );
}
