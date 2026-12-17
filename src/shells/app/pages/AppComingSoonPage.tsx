import { useTranslation } from 'react-i18next';
import { PageLayout } from '@/shared/layout';
import { EmptyState } from '@/shared/ui';

/** Placeholder for every module route that does not exist yet. */
export function AppComingSoonPage() {
  const { t } = useTranslation('shell');
  return (
    <PageLayout title={t('app.comingSoon.title')}>
      <EmptyState title={t('states.emptyTitle', { ns: 'common' })} description={t('app.comingSoon.text')} />
    </PageLayout>
  );
}
