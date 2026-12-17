import { useTranslation } from 'react-i18next';
import { Skeleton, WidgetCard } from '@/shared/ui';
import { Section } from './Section';
import styles from './ProductPreview.module.css';

const WIDGETS = ['widgetJournal', 'widgetAlerts', 'widgetRisk'] as const;
const RAIL_ITEMS = [0, 1, 2, 3];

/** Layout preview made of placeholders only: no numbers, charts or claims are invented. */
export function ProductPreview() {
  const { t } = useTranslation('shell');
  return (
    <Section id="preview" title={t('public.preview.title')} subtitle={t('public.preview.text')}>
      <div className={styles.frame} aria-hidden="true">
        <div className={styles.rail}>
          {RAIL_ITEMS.map((item) => (
            <Skeleton key={item} width="24px" height="24px" className={styles.dot} />
          ))}
        </div>
        <div className={styles.body}>
          <Skeleton width="40%" height="1.5em" />
          <div className={styles.widgets}>
            {WIDGETS.map((key) => (
              <WidgetCard key={key} title={t(`public.preview.${key}`)}>
                <div className={styles.lines}>
                  <Skeleton width="90%" />
                  <Skeleton width="70%" />
                  <Skeleton width="55%" />
                </div>
              </WidgetCard>
            ))}
          </div>
        </div>
      </div>
      <p className={styles.caption}>{t('public.preview.caption')}</p>
    </Section>
  );
}
