import { useTranslation } from 'react-i18next';
import { PageLayout } from '@/shared/layout';
import { DataView } from '@/shared/ui';
import type { DataColumn } from '@/shared/ui';

interface ModuleRow {
  id: string;
  status: 'enabled' | 'disabled' | 'updating';
}

/** Sample rows only: the real list comes from module_state in M6. */
const SAMPLE_ROWS: ModuleRow[] = [
  { id: 'journal', status: 'disabled' },
  { id: 'sessions', status: 'disabled' },
];

export function AdminHomePage() {
  const { t } = useTranslation('shell');
  const columns: DataColumn<ModuleRow>[] = [
    { key: 'module', header: t('admin.home.moduleColumn'), render: (row) => t(`admin.modules.${row.id}`) },
    {
      key: 'status',
      header: t('admin.home.statusColumn'),
      render: (row) => t(`status.${row.status}`, { ns: 'common' }),
    },
  ];
  return (
    <PageLayout title={t('admin.home.title')}>
      <DataView
        caption={t('admin.home.caption')}
        columns={columns}
        rows={SAMPLE_ROWS}
        getRowKey={(row) => row.id}
        emptyTitle={t('admin.home.emptyTitle')}
        errorTitle={t('admin.home.errorTitle')}
        retryLabel={t('actions.retry', { ns: 'common' })}
      />
    </PageLayout>
  );
}
