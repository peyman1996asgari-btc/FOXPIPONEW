import { useTranslation } from 'react-i18next';
import { formatDateTime } from '@/shared/format/date';
import { formatSigned } from '@/shared/format/number';
import { PageLayout } from '@/shared/layout';
import { SYMBOL_INFO } from '@/shared/market/quotes';
import { EmptyState, ErrorState, Notice, Panel, Skeleton, Stats, cx } from '@/shared/ui';
import { NewTradeForm } from '../components/NewTradeForm';
import { OpenPosition } from '../components/OpenPosition';
import { loadTrades, useTrades } from '../data/store';
import styles from '../components/paper.module.css';

export default function PaperTradingPage() {
  const { t, i18n } = useTranslation('paper-trading');
  const common = useTranslation('common').t;
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const { phase, trades } = useTrades();
  const openList = trades.filter((x) => x.status === 'open');
  const closed = trades.filter((x) => x.status === 'closed');
  const net = closed.reduce((sum, x) => sum + (x.pnl ?? 0), 0);
  const wins = closed.filter((x) => (x.pnl ?? 0) > 0).length;

  return (
    <PageLayout title={t('name')}>
      <div className={styles.page}>
        <Notice>{t('simulation')}</Notice>
        <Panel tone="paper" title={t('newTrade')}>
          <NewTradeForm />
        </Panel>
        {phase === 'loading' ? (
          <Skeleton height="120px" />
        ) : phase === 'failed' ? (
          <ErrorState
            title={t('loadFailed')}
            retryLabel={common('actions.retry')}
            onRetry={() => void loadTrades()}
          />
        ) : (
          <>
            <Panel tone="paper" title={t('openTitle')}>
              {openList.length ? (
                <ul className={styles.list}>
                  {openList.map((x) => (
                    <OpenPosition key={x.id} trade={x} />
                  ))}
                </ul>
              ) : (
                <EmptyState title={t('noOpen')} />
              )}
              <p className={styles.muted}>{t('autoNote')}</p>
            </Panel>
            {closed.length ? (
              <Panel tone="paper" title={t('historyTitle')}>
                <Stats
                  items={[
                    {
                      key: 'net',
                      label: t('net'),
                      value: `${formatSigned(net)} $`,
                      tone: net < 0 ? 'bad' : 'good',
                    },
                    { key: 'count', label: t('count'), value: String(closed.length) },
                    {
                      key: 'wins',
                      label: t('winRate'),
                      value: `${Math.round((wins / closed.length) * 100)}%`,
                    },
                  ]}
                />
                <ul className={styles.history}>
                  {closed.slice(0, 50).map((x) => (
                    <li key={x.id} className={styles.row}>
                      <span>
                        <bdi dir="ltr">{SYMBOL_INFO[x.symbol].label}</bdi> {t(x.direction)}،{' '}
                        {t(`reason.${x.close_reason}`)}
                      </span>
                      <span className={styles.muted}>{formatDateTime(x.closed_at ?? x.opened_at, lang)}</span>
                      <bdi dir="ltr" className={cx((x.pnl ?? 0) < 0 ? styles.bad : styles.good)}>
                        {formatSigned(x.pnl ?? 0)} $
                      </bdi>
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : null}
          </>
        )}
      </div>
    </PageLayout>
  );
}
