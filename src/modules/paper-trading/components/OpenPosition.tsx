import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toAppError } from '@/core/api/errors';
import { reportError } from '@/core/errors/report';
import { formatNumber, formatSigned } from '@/shared/format/number';
import { positionResult } from '@/shared/market/contract';
import { SYMBOL_INFO } from '@/shared/market/quotes';
import { useQuote } from '@/shared/market/useQuote';
import { Button, cx } from '@/shared/ui';
import { close } from '../data/store';
import type { PaperTrade } from '../data/trades.repository';
import styles from './paper.module.css';

/** One open position with its floating result. */
export function OpenPosition({ trade, compact = false }: { trade: PaperTrade; compact?: boolean }) {
  const { t } = useTranslation('paper-trading');
  const common = useTranslation('common').t;
  const quote = useQuote(trade.symbol);
  const info = SYMBOL_INFO[trade.symbol];
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const usable = quote.price !== null && (quote.status === 'live' || quote.status === 'delayed');
  const floating = positionResult(trade, quote.price);

  const onClose = async () => {
    if (!usable) return;
    setBusy(true);
    setFailure('');
    try {
      await close(trade, quote.price!, 'manual');
    } catch (error) {
      reportError(error, { moduleId: 'paper-trading', code: 'PAPER_CLOSE_FAILED' });
      setFailure(common(`errors.${toAppError(error).code}`));
    }
    setBusy(false);
  };

  return (
    <li className={cx(styles.position, trade.direction === 'buy' ? styles.buy : styles.sell)}>
      <div className={styles.row}>
        <strong>
          <bdi dir="ltr">{info.label}</bdi> {t(trade.direction)} <bdi dir="ltr">{trade.volume}</bdi>
        </strong>
        <bdi
          dir="ltr"
          className={cx(styles.result, floating !== null && floating < 0 ? styles.bad : styles.good)}
        >
          {floating === null ? '—' : `${formatSigned(floating)} $`}
        </bdi>
      </div>
      {compact ? null : (
        <>
          <dl className={styles.levels}>
            {(
              [
                ['entry', trade.entry_price],
                ['price', quote.price],
                ['stop', trade.stop_loss],
                ['target', trade.take_profit],
              ] as const
            ).map(([key, value]) => (
              <div key={key}>
                <dt>{t(key)}</dt>
                <dd dir="ltr">{value === null ? '—' : formatNumber(value, info.decimals)}</dd>
              </div>
            ))}
          </dl>
          <div className={styles.row}>
            <Button variant="secondary" loading={busy} disabled={!usable} onClick={() => void onClose()}>
              {t('close')}
            </Button>
            {usable ? null : <span className={styles.muted}>{t('noPrice')}</span>}
          </div>
          {failure ? (
            <p role="alert" className={styles.bad}>
              {failure}
            </p>
          ) : null}
        </>
      )}
    </li>
  );
}
