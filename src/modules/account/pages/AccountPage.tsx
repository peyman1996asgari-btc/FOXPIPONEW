import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Slot } from '@/core/modules';
import { PageLayout, ResponsiveGrid } from '@/shared/layout';
import { ErrorState, Skeleton } from '@/shared/ui';
import { ensureProfile, useProfileState } from '../account.store';
import { AvatarSection } from '../components/AvatarSection';
import { EmailSection } from '../components/EmailSection';
import { PasswordSection } from '../components/PasswordSection';
import { ProfileSection } from '../components/ProfileSection';

/** /app/account: profile, avatar, email, password and the settings other modules add (slot account.sections). */
export default function AccountPage() {
  const { t } = useTranslation('account');
  const { phase } = useProfileState();
  useEffect(() => {
    void ensureProfile();
  }, []);
  return (
    <PageLayout title={t('title')}>
      {phase === 'failed' ? (
        <ErrorState
          title={t('loadFailed')}
          retryLabel={t('retry')}
          onRetry={() => void ensureProfile(true)}
        />
      ) : phase === 'idle' || phase === 'loading' ? (
        <div aria-busy="true">
          <Skeleton height="120px" />
        </div>
      ) : (
        <ResponsiveGrid>
          <ProfileSection />
          <AvatarSection />
          <EmailSection />
          <PasswordSection />
          <Slot id="account.sections" />
        </ResponsiveGrid>
      )}
    </PageLayout>
  );
}

