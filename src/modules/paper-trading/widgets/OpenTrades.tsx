import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Skeleton, WidgetCard } from '@/shared/ui';
import { OpenPosition } from '../components/OpenPosition';
import { useTrades } from '../data/store';
import styles from '../components/paper.module.css';

export default function OpenTrades() {
  const { t } = useTranslation('paper-trading');
  const { phase, trades } = useTrades();
  const openList = trades.filter((x) => x.status === 'open').slice(0, 3);
  return (
    <WidgetCard title={t('openTitle')} size="md">
      {phase === 'loading' ? (
        <Skeleton width="80%" />
      ) : openList.length ? (
        <ul className={styles.list}>
          {openList.map((x) => (
            <OpenPosition key={x.id} trade={x} compact />
          ))}
        </ul>
      ) : (
        <p className={styles.muted}>{t(phase === 'failed' ? 'loadFailed' : 'noOpen')}</p>
      )}
      <Link className={styles.widgetLink} to="/app/paper-trading">
        {t('newTrade')}
      </Link>
    </WidgetCard>
  );
}
