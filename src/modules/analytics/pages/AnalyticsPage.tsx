import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { formatDateTime } from '@/shared/format/date';
import { PageLayout } from '@/shared/layout';
import { Button, DataView, EmptyState, ErrorState, Select, Skeleton } from '@/shared/ui';
import type { DataColumn } from '@/shared/ui';
import { BarChart } from '../components/BarChart';
import styles from '../components/analytics.module.css';
import { loadSummary } from '../data/analytics.repository';
import { BUCKETS, RANGES, isEmptySummary } from '../data/analytics.schemas';
import type { Bucket, Summary } from '../data/analytics.schemas';

type TopPage = Summary['top_pages'][number];
const label = (iso: string, bucket: Bucket): string =>
  bucket === 'month' ? iso.slice(0, 7) : iso.slice(5, 10);

/** /admin/analytics: real, privacy-safe site statistics. No IP address, no email, no per-person trail: only counts. */
export default function AnalyticsPage() {
  const { t, i18n } = useTranslation('analytics');
  const common = useTranslation('common').t;
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const [range, setRange] = useState<number>(30);
  const [bucket, setBucket] = useState<Bucket>('day');
  const [data, setData] = useState<Summary | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setData(await loadSummary(range, bucket));
    } catch (error) {
      reportError(error, { moduleId: 'analytics', code: 'ANALYTICS_LOAD_FAILED' });
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [range, bucket]);
  useEffect(() => {
    void load();
  }, [load]);

  const cards: Array<[keyof Summary['totals'], string]> = [
    ['page_views', 'pageViews'],
    ['unique_visitors', 'uniqueVisitors'],
    ['registered_users', 'registeredUsers'],
    ['new_signups', 'newSignups'],
    ['confirmed_signups', 'confirmedSignups'],
    ['active_users', 'activeUsers'],
    ['sign_ins', 'signIns'],
  ];
  const columns: DataColumn<TopPage>[] = [
    { key: 'path', header: t('top.path'), render: (r) => <span dir="ltr">{r.path}</span> },
    { key: 'views', header: t('top.views'), render: (r) => <span dir="ltr">{r.views}</span> },
    { key: 'visitors', header: t('top.visitors'), render: (r) => <span dir="ltr">{r.visitors}</span> },
  ];

  return (
    <PageLayout
      title={t('title')}
      width="full"
      actions={
        <Button variant="secondary" onClick={() => void load()}>
          {t('refresh')}
        </Button>
      }
    >
      <div className={styles.stack}>
        <div className={styles.filters}>
          <Select
            label={t('range')}
            value={String(range)}
            options={RANGES.map((r) => ({ value: String(r), label: t('rangeDays', { count: r }) }))}
            onChange={(e) => setRange(Number(e.target.value))}
          />
          <Select
            label={t('bucket')}
            value={bucket}
            options={BUCKETS.map((b) => ({ value: b, label: t(`buckets.${b}`) }))}
            onChange={(e) => setBucket(e.target.value as Bucket)}
          />
        </div>
        {failed ? (
          <ErrorState
            title={common('states.errorTitle')}
            message={t('loadFailed')}
            retryLabel={common('actions.retry')}
            onRetry={() => void load()}
          />
        ) : loading && !data ? (
          <div aria-busy="true">
            <Skeleton height="120px" />
          </div>
        ) : data && isEmptySummary(data) ? (
          <>
            <EmptyState title={t('emptyTitle')} description={t('emptyText')} />
            <ul className={styles.cards}>
              <li className={styles.card}>
                <span className={styles.hint}>{t('cards.registeredUsers')}</span>
                <span className={styles.value} dir="ltr">
                  {data.totals.registered_users}
                </span>
              </li>
            </ul>
          </>
        ) : data ? (
          <>
            <ul className={styles.cards} aria-busy={loading || undefined}>
              {cards.map(([key, name]) => (
                <li key={key} className={styles.card}>
                  <span className={styles.hint}>{t(`cards.${name}`)}</span>
                  <span className={styles.value} dir="ltr">
                    {data.totals[key]}
                  </span>
                  <span className={styles.hint}>{t(`cardHints.${name}`)}</span>
                </li>
              ))}
            </ul>
            <BarChart
              title={t('charts.views')}
              summary={t('charts.summary', { total: data.totals.page_views })}
              points={data.series.map((s) => ({ label: label(s.t, data.bucket), value: s.views }))}
            />
            <BarChart
              title={t('charts.signups')}
              summary={t('charts.summary', { total: data.totals.new_signups })}
              points={data.series.map((s) => ({ label: label(s.t, data.bucket), value: s.signups }))}
            />
            <BarChart
              title={t('charts.signIns')}
              summary={t('charts.summary', { total: data.totals.sign_ins })}
              points={data.series.map((s) => ({ label: label(s.t, data.bucket), value: s.sign_ins }))}
            />
            <section>
              <h2>{t('top.title')}</h2>
              <DataView
                caption={t('top.title')}
                columns={columns}
                rows={data.top_pages}
                getRowKey={(r) => r.path}
                emptyTitle={t('top.empty')}
                errorTitle={common('states.errorTitle')}
                retryLabel={common('actions.retry')}
              />
            </section>
            <p className={styles.hint}>
              {t('generatedAt', { time: formatDateTime(data.generated_at, lang) ?? '' })}
            </p>
          </>
        ) : null}
        <section className={styles.notes}>
          <h2>{t('notes.title')}</h2>
          <ul>
            <li>{t('notes.privacy')}</li>
            <li>{t('notes.visitors')}</li>
            <li>{t('notes.dnt')}</li>
            <li>{t('notes.activeDays')}</li>
            <li>{t('notes.signIns')}</li>
            <li>{t('notes.failedLogins')}</li>
            <li>{t('notes.utc')}</li>
          </ul>
        </section>
      </div>
    </PageLayout>
  );
}
