import { useTranslation } from 'react-i18next';
import { PageLayout, ResponsiveGrid } from '@/shared/layout';
import { Skeleton, WidgetCard } from '@/shared/ui';
import styles from './AppHomePage.module.css';

/** Dashboard stand-in: shows the widget grid with placeholders until the modules provide real widgets (M6, M7). */
export function AppHomePage() {
  const { t } = useTranslation('shell');
  return (
    <PageLayout title={t('app.home.title')} width="full">
      <ResponsiveGrid>
        <WidgetCard title={t('app.home.overview')} size="lg">
          <p className={styles.note}>{t('app.home.placeholder')}</p>
        </WidgetCard>
        <WidgetCard title={t('app.home.journal')} size="md">
          <div className={styles.lines}>
            <Skeleton width="85%" />
            <Skeleton width="65%" />
          </div>
        </WidgetCard>
        <WidgetCard title={t('app.home.alerts')}>
          <div className={styles.lines}>
            <Skeleton width="75%" />
            <Skeleton width="50%" />
          </div>
        </WidgetCard>
        <WidgetCard title={t('app.home.risk')}>
          <div className={styles.lines}>
            <Skeleton width="80%" />
            <Skeleton width="60%" />
          </div>
        </WidgetCard>
      </ResponsiveGrid>
    </PageLayout>
  );
}
