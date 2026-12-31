import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/shared/format/number';
import type { Leg } from '../logic/plan';
import styles from './calculator.module.css';

/** Stop, entries and target drawn to scale, the higher price on top. */
export function Ladder({ legs, sl, digits }: { legs: Leg[]; sl: number; digits: number }) {
  const { t } = useTranslation('calculator');
  const levels = [
    { key: 'tp', label: t('levels.tp'), price: legs[0]!.tp, kind: styles.tp },
    ...legs.map((l, i) => ({
      key: `e${i}`,
      label: t('levels.entry', { n: i + 1 }),
      price: l.entry,
      kind: styles.entry,
    })),
    { key: 'sl', label: t('levels.sl'), price: sl, kind: styles.sl },
  ].sort((a, b) => b.price - a.price);
  const top = levels[0]!.price;
  const span = top - levels[levels.length - 1]!.price || 1;
  return (
    <ol className={styles.ladder} aria-label={t('levels.title')}>
      {levels.map((level, i) => {
        const gap = i === 0 ? 0 : (levels[i - 1]!.price - level.price) / span;
        return (
          <li key={level.key} className={level.kind} style={{ marginBlockStart: `${gap * 160}px` }}>
            <span>{level.label}</span>
            <bdi dir="ltr">{formatNumber(level.price, digits)}</bdi>
          </li>
        );
      })}
    </ol>
  );
}
