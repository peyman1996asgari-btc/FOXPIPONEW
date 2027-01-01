import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/icons';
import type { Snapshot } from '../logic/sessions';
import { clockLabel, duration } from '../logic/time';
import styles from './classic.module.css';

/** Shown while the foreign exchange market is closed (weekend or holiday). The session clock is forex only. */
export function MarketClosed({ snapshot, tz }: { snapshot: Snapshot; tz: string }) {
  const { t, i18n } = useTranslation('sessions');
  if (!snapshot.marketClosed) return null;
  const day = new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'fa-IR-u-ca-gregory-nu-latn', {
    timeZone: tz,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(snapshot.reopensAt);
  return (
    <div className={styles.closed} role="status">
      <span className={styles.closedIcon} aria-hidden="true">
        <Icon name="lock" />
      </span>
      <p className={styles.closedTitle}>{t('closedForex')}</p>
      <p className={styles.closedWhen}>
        {t('reopens')} <strong>{day}</strong> <bdi dir="ltr">{clockLabel(snapshot.reopensAt, tz)}</bdi>
      </p>
      <p className={styles.closedCount}>
        <bdi dir="ltr">{duration(snapshot.reopensAt - snapshot.now)}</bdi> {t('untilOpen')}
      </p>
    </div>
  );
}
