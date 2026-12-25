import { useTranslation } from 'react-i18next';
import { formatNumber, formatSigned } from '@/shared/format/number';
import { SYMBOL_INFO } from '@/shared/market/quotes';
import type { SymbolId } from '@/shared/market/quotes';
import { useQuote } from '@/shared/market/useQuote';
import { cx } from '@/shared/ui';
import styles from './prices.module.css';

/** One symbol: price, change since the first price seen today, and how fresh it is. */
export function PriceCard({ symbol, detailed = false }: { symbol: SymbolId; detailed?: boolean }) {
  const { t, i18n } = useTranslation('prices');
  const quote = useQuote(symbol);
  const info = SYMBOL_INFO[symbol];
  const change = quote.changePct;
  return (
    <article className={cx(styles.card, styles[symbol])}>
      <header className={styles.head}>
        <h3 className={styles.symbol} dir="ltr">
          {info.label}
        </h3>
        <span className={cx(styles.status, styles[quote.status])}>{t(`status.${quote.status}`)}</span>
      </header>
      <p className={styles.price} dir="ltr">
        {quote.price === null ? '—' : formatNumber(quote.price, info.decimals)}
      </p>
      <p className={cx(styles.change, change !== null && change < 0 ? styles.down : styles.up)}>
        {change === null ? (
          t('noChange')
        ) : (
          <bdi dir="ltr">
            {formatSigned(change, 2)}% {change < 0 ? '▼' : '▲'}
          </bdi>
        )}
      </p>
      {detailed ? (
        <p className={styles.meta}>
          {t(`names.${symbol}`)}
          {quote.price === null ? null : (
            <>
              <br />
              {t('updated')}{' '}
              {new Intl.DateTimeFormat(i18n.language === 'fa' ? 'fa-IR-u-nu-latn' : 'en-GB', {
                hour: '2-digit',
                minute: '2-digit',
                month: 'short',
                day: 'numeric',
              }).format(quote.at)}
            </>
          )}
        </p>
      ) : null}
    </article>
  );
}
