import { useTranslation } from 'react-i18next';
import { Slot, WidgetEntry, useHomeWidgets } from '@/core/modules';
import { PageLayout, ResponsiveGrid } from '@/shared/layout';
import { WidgetCard } from '@/shared/ui';
import styles from './AppHomePage.module.css';

/** Dashboard: the cards come from the module manifests (table 9.1). With no enabled module only the overview card shows. */
export function AppHomePage() {
  const { t } = useTranslation('shell');
  const widgets = useHomeWidgets();
  return (
    <PageLayout title={t('app.home.title')} width="full">
      <Slot id="home.top" />
      <ResponsiveGrid>
        <WidgetCard title={t('app.home.overview')} size="lg">
          <p className={styles.note}>{t('app.home.placeholder')}</p>
        </WidgetCard>
        {widgets.map((entry) => (
          <WidgetEntry key={entry.key} entry={entry} />
        ))}
      </ResponsiveGrid>
    </PageLayout>
  );
}
