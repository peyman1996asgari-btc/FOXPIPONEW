import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Slot, WidgetEntry, useHomeWidgets, useMenu, useModuleStateRows, useRegistry } from '@/core/modules';
import { Icon } from '@/shared/icons';
import { PageLayout, ResponsiveGrid } from '@/shared/layout';
import { Badge, EmptyState, WidgetCard } from '@/shared/ui';
import styles from './AppHomePage.module.css';

/** Dashboard. Every card shows real data: the widgets the modules declare, the person's real menu, and the real status of the feature modules. Nothing is invented. */
export function AppHomePage() {
  const { t } = useTranslation('shell');
  const common = useTranslation('common').t;
  const widgets = useHomeWidgets();
  const menu = useMenu('app');
  const registry = useRegistry();
  const rows = useModuleStateRows();
  const features = registry.modules.filter((m) => m.kind === 'feature');
  // Ordinary people never see "disabled" sections (they are hidden), only enabled and updating ones.
  const visible = features.flatMap((m) => {
    const status = rows.get(m.id)?.status ?? m.defaultStatus;
    return status === 'disabled' ? [] : [{ id: m.id, nameKey: m.nameKey, status }];
  });
  return (
    <PageLayout title={t('app.home.title')} width="full">
      <Slot id="home.top" />
      <ResponsiveGrid>
        {widgets.map((entry) => (
          <WidgetEntry key={entry.key} entry={entry} />
        ))}
        <WidgetCard title={t('app.home.quickTitle')} size="md">
          {menu.length === 0 ? (
            <p className={styles.note}>{t('app.home.quickEmpty')}</p>
          ) : (
            <ul className={styles.list}>
              {menu.map((e) => (
                <li key={e.id} className={styles.row}>
                  <Link to={e.to} className={styles.link}>
                    <Icon name={e.icon} size={18} />
                    {t(e.labelKey)}
                  </Link>
                  {e.badge ? <Badge tone="warning">{common(`status.${e.badge}`)}</Badge> : null}
                </li>
              ))}
            </ul>
          )}
        </WidgetCard>
        <WidgetCard title={t('app.home.sectionsTitle')} size="md">
          {visible.length === 0 ? (
            <EmptyState
              title={t('app.home.sectionsEmptyTitle')}
              description={t('app.home.sectionsEmptyText')}
            />
          ) : (
            <ul className={styles.list}>
              {visible.map((m) => (
                <li key={m.id} className={styles.row}>
                  <span>{t(m.nameKey)}</span>
                  <Badge tone={m.status === 'enabled' ? 'success' : 'warning'}>{common(`status.${m.status}`)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </WidgetCard>
      </ResponsiveGrid>
    </PageLayout>
  );
}
