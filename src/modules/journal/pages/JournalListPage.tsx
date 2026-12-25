import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { formatDateTime } from '@/shared/format/date';
import { formatSigned } from '@/shared/format/number';
import { PageLayout } from '@/shared/layout';
import { Button, ButtonLink, DataView, Segmented, Select, cx } from '@/shared/ui';
import type { DataColumn } from '@/shared/ui';
import styles from '../components/journal.module.css';
import { Overview } from '../components/Overview';
import { Transfer } from '../components/Transfer';
import { useAllEntries } from '../components/useAllEntries';
import { PAGE_SIZE } from '../data/journal.schemas';
import type { Entry } from '../data/journal.schemas';
import { tradeTime } from '../logic/trade';

type Kind = 'all' | 'trades' | 'notes';

/** /app/journal: figures, then the person's own entries, newest first. A table from medium up, cards on phones. */
export default function JournalListPage() {
  const { t, i18n } = useTranslation('journal');
  const common = useTranslation('common').t;
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const notice = (useLocation().state as { notice?: unknown } | null)?.notice;
  const list = useAllEntries();
  const [kind, setKind] = useState<Kind>('all');
  const [symbol, setSymbol] = useState('');
  const [shown, setShown] = useState(PAGE_SIZE);

  const symbols = [...new Set(list.entries.flatMap((e) => (e.symbol ? [e.symbol] : [])))].sort();
  const rows = list.entries.filter(
    (e) => (kind === 'all' || Boolean(e.symbol) === (kind === 'trades')) && (!symbol || e.symbol === symbol),
  );
  const columns: DataColumn<Entry>[] = [
    {
      key: 'title',
      header: t('fields.title'),
      render: (e) => (
        <Link className={styles.link} to={`/app/journal/${e.id}`} dir="auto">
          {e.title}
        </Link>
      ),
    },
    {
      key: 'result',
      header: t('fields.result'),
      render: (e) =>
        e.pnl === null ? (
          '—'
        ) : (
          <bdi dir="ltr" className={cx(e.pnl < 0 ? styles.error : styles.success)}>
            {formatSigned(e.pnl)} $
          </bdi>
        ),
    },
    {
      key: 'created',
      header: t('fields.date'),
      render: (e) => <bdi>{formatDateTime(tradeTime(e), lang) ?? ''}</bdi>,
    },
  ];

  return (
    <PageLayout title={t('name')} actions={<ButtonLink to="/app/journal/new">{t('new')}</ButtonLink>}>
      <div className={styles.page}>
        <p role="status" className={styles.success}>
          {notice === 'saved' || notice === 'deleted' ? t(`notice.${notice}`) : ''}
        </p>
        <Overview entries={list.entries} />
        {symbols.length ? (
          <div className={styles.filters}>
            <Segmented
              label={t('filter.kind')}
              value={kind}
              options={(['all', 'trades', 'notes'] as const).map((k) => ({
                value: k,
                label: t(`filter.${k}`),
              }))}
              onChange={setKind}
            />
            <Select
              label={t('trade.symbol')}
              value={symbol}
              options={[
                { value: '', label: t('filter.all') },
                ...symbols.map((s) => ({ value: s, label: s })),
              ]}
              onChange={(e) => setSymbol(e.target.value)}
            />
          </div>
        ) : null}
        <DataView
          caption={t('list.caption')}
          columns={columns}
          rows={rows.slice(0, shown)}
          getRowKey={(e) => e.id}
          loading={list.phase === 'loading'}
          error={list.phase === 'failed'}
          emptyTitle={t('list.emptyTitle')}
          emptyDescription={t('list.emptyText')}
          errorTitle={t('list.loadFailed')}
          retryLabel={common('actions.retry')}
          onRetry={list.reload}
        />
        {rows.length > shown ? (
          <div className={styles.actions}>
            <Button variant="secondary" onClick={() => setShown((n) => n + PAGE_SIZE)}>
              {t('list.more')}
            </Button>
          </div>
        ) : null}
        {list.phase === 'ready' ? <Transfer entries={list.entries} onImported={list.reload} /> : null}
      </div>
    </PageLayout>
  );
}
