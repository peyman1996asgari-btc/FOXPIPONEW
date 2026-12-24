import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { formatDateTime } from '@/shared/format/date';
import { ButtonLink, EmptyState, ErrorState, Skeleton, WidgetCard } from '@/shared/ui';
import styles from '../components/journal.module.css';
import { useEntries } from '../components/useEntries';

const SHOWN = 3;

/** Dashboard widget journal.latest: the three newest entries. */
export default function LatestEntries() {
  const { t, i18n } = useTranslation('journal');
  const common = useTranslation('common').t;
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const { phase, entries, retry } = useEntries(SHOWN);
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
