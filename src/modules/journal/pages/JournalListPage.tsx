import { Link, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { formatDateTime } from '@/shared/format/date';
import { PageLayout } from '@/shared/layout';
import { Button, ButtonLink, DataView } from '@/shared/ui';
import type { DataColumn } from '@/shared/ui';
import styles from '../components/journal.module.css';
import { useEntries } from '../components/useEntries';
import { PAGE_SIZE } from '../data/journal.schemas';
import type { EntrySummary } from '../data/journal.schemas';

/** /app/journal: the person's own entries, newest first. A table from medium up, cards on phones. */
export default function JournalListPage() {
  const { t, i18n } = useTranslation('journal');
  const common = useTranslation('common').t;
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const notice = (useLocation().state as { notice?: unknown } | null)?.notice;
  const list = useEntries(PAGE_SIZE);
  const date = (iso: string) => <bdi>{formatDateTime(iso, lang) ?? ''}</bdi>;
  const columns: DataColumn<EntrySummary>[] = [
    {
      key: 'title',
      header: t('fields.title'),
      render: (e) => (
        <Link className={styles.link} to={`/app/journal/${e.id}`} dir="auto">
          {e.title}
        </Link>
      ),
    },
    { key: 'created', header: t('fields.created'), render: (e) => date(e.created_at) },
    { key: 'updated', header: t('fields.updated'), render: (e) => date(e.updated_at) },
  ];
  return (
    <PageLayout title={t('name')} actions={<ButtonLink to="/app/journal/new">{t('new')}</ButtonLink>}>
      <p role="status" className={styles.success}>
        {notice === 'saved' || notice === 'deleted' ? t(`notice.${notice}`) : ''}
      </p>
      <DataView
        caption={t('list.caption')}
        columns={columns}
        rows={list.entries}
        getRowKey={(e) => e.id}
        loading={list.phase === 'loading'}
        error={list.phase === 'failed'}
        emptyTitle={t('list.emptyTitle')}
        emptyDescription={t('list.emptyText')}
        errorTitle={t('list.loadFailed')}
        retryLabel={common('actions.retry')}
        onRetry={list.retry}
      />
      {list.hasMore ? (
        <div className={styles.actions}>
          <Button variant="secondary" loading={list.moreBusy} onClick={() => void list.loadMore()}>
            {t('list.more')}
          </Button>
        </div>
      ) : null}
      {list.moreFailed ? (
        <p role="alert" className={styles.error}>
          {t('list.loadFailed')}
        </p>
      ) : null}
    </PageLayout>
  );
}
