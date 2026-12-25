import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { formatDateTime } from '@/shared/format/date';
import { formatSigned } from '@/shared/format/number';
import { ButtonLink, EmptyState, ErrorState, Skeleton, WidgetCard } from '@/shared/ui';
import styles from '../components/journal.module.css';
import { useAllEntries } from '../components/useAllEntries';
import { tradeStats } from '../logic/trade';

const SHOWN = 3;

/** Dashboard widget journal.latest: the three newest entries. */
export default function LatestEntries() {
  const { t, i18n } = useTranslation('journal');
  const common = useTranslation('common').t;
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const { phase, entries: all, reload: retry } = useAllEntries();
  const entries = all.slice(0, SHOWN);
  const stats = tradeStats(all);
  return (
    <WidgetCard title={t('widget.title')} size="md">
      {phase === 'loading' ? (
        <Skeleton width="80%" />
      ) : phase === 'failed' ? (
        <ErrorState title={t('list.loadFailed')} retryLabel={common('actions.retry')} onRetry={retry} />
      ) : entries.length === 0 ? (
        <EmptyState title={t('list.emptyTitle')} />
      ) : (
        <ul className={styles.list}>
          {entries.map((e) => (
            <li key={e.id}>
              <Link className={styles.link} to={`/app/journal/${e.id}`} dir="auto">
                {e.title}
              </Link>
              <div className={styles.meta}>
                <bdi>{formatDateTime(e.created_at, lang) ?? ''}</bdi>
              </div>
            </li>
          ))}
        </ul>
      )}
      {stats.trades ? (
        <p className={styles.meta}>
          {t('stats.net')}: <bdi dir="ltr">{formatSigned(stats.net)} $</bdi> | {t('stats.trades')}:{' '}
          {stats.trades}
        </p>
      ) : null}
      <div className={styles.actions}>
        <ButtonLink to="/app/journal/new" variant="secondary">
          {t('new')}
        </ButtonLink>
        <ButtonLink to="/app/journal" variant="ghost">
          {t('widget.openAll')}
        </ButtonLink>
      </div>
    </WidgetCard>
  );
}
