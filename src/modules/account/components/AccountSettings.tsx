import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorState, Skeleton } from '@/shared/ui';
import { ensureProfile, useProfileState } from '../account.store';
import { AvatarSection } from './AvatarSection';
import { EmailSection } from './EmailSection';
import { PasswordSection } from './PasswordSection';
import { ProfileSection } from './ProfileSection';

/** The account cards inside the Settings page: profile, avatar, email and password. */
export default function AccountSettings() {
  const { t } = useTranslation('account');
  const { phase } = useProfileState();
  useEffect(() => {
    void ensureProfile();
  }, []);
  if (phase === 'failed')
    return (
      <ErrorState title={t('loadFailed')} retryLabel={t('retry')} onRetry={() => void ensureProfile(true)} />
    );
  if (phase === 'idle' || phase === 'loading')
    return (
      <div aria-busy="true">
        <Skeleton height="120px" />
      </div>
    );
  return (
    <>
      <ProfileSection />
      <AvatarSection />
      <EmailSection />
      <PasswordSection />
    </>
  );
}
