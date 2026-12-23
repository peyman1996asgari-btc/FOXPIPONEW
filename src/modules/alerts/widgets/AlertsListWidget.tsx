import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button, EmptyState, ErrorState, Skeleton, WidgetCard } from '@/shared/ui';
import { refreshAlerts, useAlertsState } from '../alerts.store';
import { FeedList } from '../components/FeedList';
import { useMarkRead } from '../components/useMarkRead';
import { useAlertsPolling } from '../lib/usePolling';
import styles from '../components/alerts.module.css';

/** Dashboard widget alerts.list: the latest unread items. */
export default function AlertsListWidget() {
  const { t } = useTranslation('alerts');
  const common = useTranslation('common').t;
  const { phase, items } = useAlertsState();
  const mark = useMarkRead();
  useAlertsPolling();
  const latest = items.filter((i) => !i.read).slice(0, 4);
  return (
    <WidgetCard title={t('widget.title')} size="md">
      {phase === 'idle' || phase === 'loading' ? (
        <Skeleton width="80%" />
      ) : phase === 'failed' ? (
        <ErrorState
          title={common('states.errorTitle')}
          retryLabel={common('actions.retry')}
          onRetry={() => void refreshAlerts()}
        />
      ) : latest.length === 0 ? (
        <EmptyState title={t('widget.empty')} />
      ) : (
        <FeedList items={latest} onMarkRead={(i) => void mark.run(i.key, [i])} busyKey={mark.busyKey} />
      )}
      <div className={styles.toolbar}>
        <Link to="/app/alerts">
          <Button variant="ghost">{t('widget.openAll')}</Button>
        </Link>
      </div>
    </WidgetCard>
  );
}
