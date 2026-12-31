import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Slot, WidgetEntry, useHomeWidgets, useMenu } from '@/core/modules';
import { PageLayout, ResponsiveGrid } from '@/shared/layout';
import { IconTile } from '@/shared/ui';
import styles from './AppHomePage.module.css';

/** Dashboard: the module banner slot, a launcher for every open section and the modules' own widgets. Nothing is invented. */
export function AppHomePage() {
  const { t } = useTranslation('shell');
  const common = useTranslation('common').t;
  const widgets = useHomeWidgets();
  const menu = useMenu('app');
  return (
    <PageLayout title={t('app.home.title')} width="full">
      <div className={styles.stack}>
        <Slot id="home.top" />
        <Slot id="home.priority" />
        <Slot id="home.board" />
        <section className={styles.launcher} aria-labelledby="home-sections">
          <h2 id="home-sections" className={styles.heading}>
            {t('app.home.quickTitle')}
          </h2>
          {menu.length === 0 ? (
            <p className={styles.note}>{t('app.home.quickEmpty')}</p>
          ) : (
            <ul className={styles.tiles}>
              {menu.map((e) => (
                <li key={e.id} className={styles.tile} data-reveal="" data-module={e.id}>
                  <Link to={e.to} className={styles.link}>
                    <IconTile name={e.icon} size="lg" />
                    <span>{t(e.labelKey)}</span>
                    {e.badge ? <small className={styles.badge}>{common(`status.${e.badge}`)}</small> : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <ResponsiveGrid>
          {widgets.map((entry) => (
            <WidgetEntry key={entry.key} entry={entry} />
          ))}
        </ResponsiveGrid>
      </div>
    </PageLayout>
  );
}
