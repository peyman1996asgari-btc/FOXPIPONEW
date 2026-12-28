import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { hasRole, useSession } from '@/core/session/store';
import { PageLayout } from '@/shared/layout';
import { Button, EmptyState, ErrorState, Skeleton } from '@/shared/ui';
import { refreshAlerts, useAlertsState } from '../alerts.store';
import { FeedList } from '../components/FeedList';
import { useMarkRead } from '../components/useMarkRead';
import { useAlertsPolling } from '../lib/usePolling';
import styles from '../components/alerts.module.css';

/** /app/alerts: the person's alerts and the public announcements in one list. */
export default function AlertsPage() {
  const { t } = useTranslation('alerts');
  const common = useTranslation('common').t;
  const session = useSession();
  const { phase, items, unread } = useAlertsState();
  const mark = useMarkRead();
  useAlertsPolling();
  const isAdmin = hasRole(session, 'admin');
  return (
    <PageLayout title={t('page.title')}>
      <div className={styles.toolbar}>
        <Button
          variant="secondary"
          disabled={unread === 0}
          loading={mark.busyKey === 'all'}
          onClick={() => void mark.run('all', items)}
        >
          {t('markAllRead')}
        </Button>
        <Button variant="ghost" onClick={() => void refreshAlerts()}>
          {t('refresh')}
        </Button>
        <Link to="/app/settings">
          <Button variant="ghost">{t('page.settings')}</Button>
        </Link>
        {isAdmin ? (
          <Link to="/admin/alerts">
            <Button variant="ghost">{t('page.manage')}</Button>
          </Link>
        ) : null}
      </div>
      {mark.failed ? (
        <p className={styles.error} role="alert">
          {t('markFailed')}
        </p>
      ) : null}
      {phase === 'idle' || phase === 'loading' ? (
        <div className={styles.stack} aria-busy="true">
          <Skeleton height="72px" />
          <Skeleton height="72px" />
        </div>
      ) : phase === 'failed' ? (
        <ErrorState
          title={common('states.errorTitle')}
          message={t('loadFailed')}
          retryLabel={common('actions.retry')}
          onRetry={() => void refreshAlerts()}
        />
      ) : items.length === 0 ? (
        <EmptyState title={t('page.emptyTitle')} description={t('page.emptyText')} />
      ) : (
        <FeedList items={items} onMarkRead={(i) => void mark.run(i.key, [i])} busyKey={mark.busyKey} />
      )}
    </PageLayout>
  );
}
