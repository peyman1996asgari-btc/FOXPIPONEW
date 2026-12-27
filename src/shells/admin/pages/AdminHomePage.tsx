import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  moduleStateStore,
  useMenu,
  useModuleStatePhase,
  useModuleStateRows,
  useRegistry,
} from '@/core/modules';
import { Icon } from '@/shared/icons';
import { PageLayout } from '@/shared/layout';
import { Badge, DataView } from '@/shared/ui';
import type { DataColumn } from '@/shared/ui';
import styles from './AdminHomePage.module.css';

interface ModuleRow {
  id: string;
  nameKey: string;
  status: 'enabled' | 'disabled' | 'updating' | null;
}

/** Admin overview: the real status of every feature module (from module_state) and shortcuts to the admin pages. No sample rows. */
export function AdminHomePage() {
  const { t } = useTranslation('shell');
  const common = useTranslation('common').t;
  const registry = useRegistry();
  const state = useModuleStateRows();
  const phase = useModuleStatePhase();
  const menu = useMenu('admin');
  const rows: ModuleRow[] = registry.modules
    .filter((m) => m.kind === 'feature')
    .map((m) => ({ id: m.id, nameKey: m.nameKey, status: state.get(m.id)?.status ?? null }));
  const count = (s: ModuleRow['status']) => rows.filter((r) => r.status === s).length;
  const columns: DataColumn<ModuleRow>[] = [
    { key: 'module', header: t('admin.home.moduleColumn'), render: (row) => t(row.nameKey) },
    {
      key: 'status',
      header: t('admin.home.statusColumn'),
      render: (row) =>
        row.status ? (
          common(`status.${row.status}`)
        ) : (
          <Badge tone="danger">{t('admin.home.notRegistered')}</Badge>
        ),
    },
  ];
  return (
    <PageLayout title={t('admin.home.title')}>
      <div className={styles.stack}>
        <section>
          <h2>{t('admin.home.summaryTitle')}</h2>
          <div className={styles.counts}>
            <Badge tone="success">
              {t('admin.home.enabled')}: {count('enabled')}
            </Badge>
            <Badge tone="warning">
              {t('admin.home.updating')}: {count('updating')}
            </Badge>
            <Badge>
              {t('admin.home.disabled')}: {count('disabled')}
            </Badge>
          </div>
        </section>
        <section>
          <h2>{t('admin.home.shortcutsTitle')}</h2>
          <ul className={styles.list}>
            {menu.map((e) => (
              <li key={e.id}>
                <Link to={e.to} className={styles.link}>
                  <Icon name={e.icon} size={18} />
                  {t(e.labelKey)}
                </Link>
              </li>
            ))}
            {registry.byId.has('alerts') ? (
              <li>
                <Link to="/admin/alerts" className={styles.link}>
                  <Icon name="megaphone" size={18} />
                  {t('admin.home.announcements')}
                </Link>
              </li>
            ) : null}
          </ul>
        </section>
        <section>
          <h2>{t('admin.home.modulesTitle')}</h2>
          <DataView
            caption={t('admin.home.caption')}
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.id}
            loading={phase === 'loading'}
            error={phase === 'failed'}
            emptyTitle={t('admin.home.emptyTitle')}
            emptyDescription={t('admin.home.emptyText')}
            errorTitle={t('admin.home.errorTitle')}
            retryLabel={common('actions.retry')}
            onRetry={() => void moduleStateStore.refresh()}
          />
        </section>
      </div>
    </PageLayout>
  );
}
