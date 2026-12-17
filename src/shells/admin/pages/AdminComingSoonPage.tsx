import { useTranslation } from 'react-i18next';
import { PageLayout } from '@/shared/layout';
import { EmptyState } from '@/shared/ui';

export function AdminComingSoonPage() {
  const { t } = useTranslation('shell');
  return (
    <PageLayout title={t('admin.comingSoon.title')}>
      <EmptyState title={t('states.emptyTitle', { ns: 'common' })} description={t('admin.comingSoon.text')} />
    </PageLayout>
  );
}
