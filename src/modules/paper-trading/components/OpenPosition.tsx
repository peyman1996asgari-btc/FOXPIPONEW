import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/icons';
import { formatNumber, formatSigned } from '@/shared/format/number';
import { positionResult } from '@/shared/market/contract';
import { SYMBOL_INFO } from '@/shared/market/quotes';
import { useQuote } from '@/shared/market/useQuote';
import { nowMs } from '@/shared/time/clock';
import { cx } from '@/shared/ui';
import type { PaperTrade } from '../data/trades.repository';
import { age, levelPosition } from '../logic/board';
import { CloseButton } from './CloseButton';
import { LevelEditor } from './LevelEditor';
import styles from './paper.module.css';

/** One open position: its floating result, levels, where the price stands between them and a quick close. */
export function OpenPosition({ trade }: { trade: PaperTrade }) {
  const { t } = useTranslation('paper-trading');
  const quote = useQuote(trade.symbol);
  const info = SYMBOL_INFO[trade.symbol];
  const floating = positionResult(trade, quote.price);
  const line = levelPosition(trade, quote.price);
  const since = age(trade.opened_at, nowMs());
  const [editing, setEditing] = useState(false);

  const losing = floating !== null && floating < 0;

  return (
    <li className={cx(styles.position, trade.direction === 'buy' ? styles.buy : styles.sell)}>
      <div className={styles.row}>
        <strong className={styles.title}>
          <span className={styles.arrow} aria-hidden="true">
            <Icon name={trade.direction === 'buy' ? 'up' : 'down'} size={22} />
          </span>
          <bdi dir="ltr">{info.label}</bdi> <span className={styles.side}>{t(trade.direction)}</span>{' '}
          <bdi dir="ltr">{trade.volume}</bdi>
        </strong>
        <bdi dir="ltr" className={cx(styles.result, losing ? styles.bad : styles.good)}>
          {floating === null ? '—' : `${formatSigned(floating)} $`}
        </bdi>
      </div>
      <dl className={styles.levels}>
        {(
          [
            ['entry', trade.entry_price],
            ['price', quote.price],
            ['stop', trade.stop_loss],
            ['target', trade.take_profit],
          ] as const
        ).map(([key, value]) => (
          <div key={key} className={styles[`level_${key}`]}>
            <dt>{t(key)}</dt>
            <dd dir="ltr">{value === null ? '—' : formatNumber(value, info.decimals)}</dd>
          </div>
        ))}
      </dl>
      {line ? (
        // Always left to right: the stop on the left, the target on the right.
        <div className={styles.line} dir="ltr" aria-hidden="true">
          <span className={styles.lineEntry} style={{ insetInlineStart: `${line.entry * 100}%` }} />
          <span className={styles.linePrice} style={{ insetInlineStart: `${line.price * 100}%` }} />
        </div>
      ) : null}
      <p className={styles.muted}>
        {t(since.days ? 'age.days' : since.hours ? 'age.hours' : 'age.minutes', since)}
      </p>
      {editing ? (
        <LevelEditor trade={trade} quote={quote} onDone={() => setEditing(false)} />
      ) : (
        <div className={styles.actions}>
          <button type="button" className={styles.editButton} onClick={() => setEditing(true)}>
            <Icon name="edit" size={18} />
            {t('editor.open')}
          </button>
          <CloseButton trade={trade} quote={quote} />
        </div>
      )}
    </li>
  );
}
