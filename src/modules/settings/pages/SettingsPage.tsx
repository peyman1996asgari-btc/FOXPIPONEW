import { useTranslation } from 'react-i18next';
import { Slot } from '@/core/modules';
import { hasRole, useSession } from '@/core/session/store';
import { PageLayout } from '@/shared/layout';
import { ButtonLink, WidgetCard } from '@/shared/ui';
import styles from './settings.module.css';

/** /app/settings: the plan, then what each module adds (the account first) (slot settings.sections). */
export default function SettingsPage() {
  const { t } = useTranslation('settings');
  const session = useSession();
  const plan = hasRole(session, 'owner') ? 'owner' : hasRole(session, 'admin') ? 'admin' : 'user';
  return (
    <PageLayout title={t('title')}>
      <div className={styles.column}>
        <WidgetCard title={t('plan.title')} size="md">
          <p>
            <strong>{t(`plan.${plan}`)}</strong>
          </p>
          <p>{t(`plan.${plan}Text`)}</p>
          {plan === 'user' ? null : (
            <ButtonLink to="/admin" variant="secondary">
              {t('plan.panel')}
            </ButtonLink>
          )}
        </WidgetCard>
        <Slot id="settings.sections" />
      </div>
    </PageLayout>
  );
}
