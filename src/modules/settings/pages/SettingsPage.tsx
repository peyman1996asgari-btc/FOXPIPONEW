import { useTranslation } from 'react-i18next';
import { Slot } from '@/core/modules';
import { hasRole, useSession } from '@/core/session/store';
import { PageLayout, ResponsiveGrid } from '@/shared/layout';
import { ButtonLink, WidgetCard } from '@/shared/ui';

/** /app/settings: the account and plan, then what each module adds (slot settings.sections). */
export default function SettingsPage() {
  const { t } = useTranslation('settings');
  const session = useSession();
  const plan = hasRole(session, 'owner') ? 'owner' : hasRole(session, 'admin') ? 'admin' : 'user';
  return (
    <PageLayout title={t('title')}>
      <ResponsiveGrid>
        <WidgetCard title={t('plan.title')} size="md">
          <p>
            <strong>{t(`plan.${plan}`)}</strong>
          </p>
          <p>{t(`plan.${plan}Text`)}</p>
          {session.status === 'authenticated' ? (
            <p>
              <bdi dir="ltr">{session.user.email}</bdi>
            </p>
          ) : null}
          <ButtonLink to="/app/account" variant="secondary">
            {t('plan.account')}
          </ButtonLink>
          {plan === 'user' ? null : (
            <ButtonLink to="/admin" variant="ghost">
              {t('plan.panel')}
            </ButtonLink>
          )}
        </WidgetCard>
        <Slot id="settings.sections" />
      </ResponsiveGrid>
    </PageLayout>
  );
}
