import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toAppError } from '@/core/api/errors';
import { reportError } from '@/core/errors/report';
import { formatNumber } from '@/shared/format/number';
import { Icon } from '@/shared/icons';
import { SYMBOL_INFO } from '@/shared/market/quotes';
import type { Quote } from '@/shared/market/quotes';
import { Button } from '@/shared/ui';
import { close } from '../data/store';
import type { PaperTrade } from '../data/trades.repository';
import styles from './paper.module.css';

/** An unanswered question goes away by itself, so a stray later tap cannot close a position. */
const CONFIRM_MS = 8000;

/** Quick close with a second confirmation. */
export function CloseButton({ trade, quote }: { trade: PaperTrade; quote: Quote }) {
  const { t } = useTranslation('paper-trading');
  const common = useTranslation('common').t;
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const usable = quote.price !== null && (quote.status === 'live' || quote.status === 'delayed');

  useEffect(() => {
    if (!asking || busy) return;
    const timer = setTimeout(() => setAsking(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [asking, busy]);

  const confirm = async () => {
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
    setAsking(false);
  };

  return (
    <div className={styles.closing}>
      {asking && usable ? (
        <div className={styles.confirm} role="group" aria-label={t('confirmTitle')}>
          <p>
            {t('confirmTitle')}{' '}
            <bdi dir="ltr">{formatNumber(quote.price!, SYMBOL_INFO[trade.symbol].decimals)}</bdi>
          </p>
          <div className={styles.confirmActions}>
            <Button variant="destructive" loading={busy} onClick={() => void confirm()}>
              {t('confirmYes')}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => setAsking(false)}>
              {t('confirmNo')}
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.row}>
          <button
            type="button"
            className={styles.closeButton}
            disabled={!usable}
            onClick={() => setAsking(true)}
          >
            <Icon name="close" size={18} />
            {t('close')}
          </button>
          {usable ? null : <span className={styles.muted}>{t('noPrice')}</span>}
        </div>
      )}
      {failure ? (
        <p role="alert" className={styles.bad}>
          {failure}
        </p>
      ) : null}
    </div>
  );
}
