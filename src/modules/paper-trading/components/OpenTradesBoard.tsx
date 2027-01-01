import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { formatSigned } from '@/shared/format/number';
import { getQuote, subscribeQuote } from '@/shared/market/quotes';
import type { SymbolId } from '@/shared/market/quotes';
import { cx } from '@/shared/ui';
import { useTrades } from '../data/store';
import { floatingTotal } from '../logic/board';
import { OpenPosition } from './OpenPosition';
import styles from './paper.module.css';

/** Redraws when any of these prices changes. */
function useLivePrices(symbols: string): void {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!symbols) return;
    const stops = symbols.split(',').map((s) => subscribeQuote(s as SymbolId, () => setTick((n) => n + 1)));
    return () => stops.forEach((stop) => stop());
  }, [symbols]);
}

/**
 * The top of the dashboard: every open position with its result, visible at once. It shows all of them whatever
 * market the person follows, because money in a position must never be out of sight.
 */
export default function OpenTradesBoard() {
  const { t } = useTranslation('paper-trading');
  const { phase, trades } = useTrades();
  const openList = trades.filter((x) => x.status === 'open');
  useLivePrices([...new Set(openList.map((x) => x.symbol))].sort().join(','));
  const { total, unpriced } = floatingTotal(openList, (s) => getQuote(s).price);

  // Nothing to say while loading: the board appears when there is something in it.
  if (phase === 'loading' || phase === 'idle') return null;

  return (
    <section className={styles.board} aria-labelledby="open-board-title">
      <header className={styles.boardHead}>
        <div>
          <h2 id="open-board-title" className={styles.boardTitle}>
            {t('openTitle')}
          </h2>
          <Link className={styles.widgetLink} to="/app/paper-trading">
            {t('newTrade')}
          </Link>
        </div>
        {openList.length ? (
          <p className={styles.total} aria-live="off">
            <span className={styles.muted}>{t('totalFloating')}</span>
            <bdi
              dir="ltr"
              className={cx(styles.totalValue, total !== null && total < 0 ? styles.bad : styles.good)}
            >
              {total === null ? '—' : `${formatSigned(total)} $`}
            </bdi>
            {unpriced && total !== null ? (
              <span className={styles.muted}>{t('unpriced', { count: unpriced })}</span>
            ) : null}
          </p>
        ) : null}
      </header>
      {openList.length ? (
        <ul className={styles.list}>
          {openList.map((x) => (
            <OpenPosition key={x.id} trade={x} />
          ))}
        </ul>
      ) : (
        <p className={styles.muted}>{t(phase === 'failed' ? 'loadFailed' : 'noOpen')}</p>
      )}
    </section>
  );
}
