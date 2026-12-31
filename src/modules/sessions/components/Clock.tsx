import { useTranslation } from 'react-i18next';
import { useFocus } from '@/shared/market/focus';
import type { Snapshot } from '../logic/sessions';
import { clockLabel, duration, gmtLabel } from '../logic/time';
import styles from './sessions.module.css';

/** The big clock, what is open, and the countdown to the next event. */
export function Clock({ snapshot, tz }: { snapshot: Snapshot; tz: string }) {
  const { t } = useTranslation('sessions');
  const { next, active, overlap, liquidity } = snapshot;
  const focus = useFocus();
  return (
    <div className={styles.clock}>
      <div className={styles.head}>
        <p className={styles.time}>
          <bdi dir="ltr">{clockLabel(snapshot.now, tz, true)}</bdi>
          <small dir="ltr">{gmtLabel(tz, snapshot.now)}</small>
        </p>
        <p className={styles.status}>
          {active.length
            ? active.map((id) => t(`names.${id}`)).join('، ')
            : t(focus === 'crypto' ? 'cryptoAlways' : 'weekend')}
        </p>
      </div>
      <dl className={styles.facts}>
        {next ? (
          <div>
            <dt>
              {t(`names.${next.id}`)}: {t(next.type === 'open' ? 'opensIn' : 'closesIn')}
            </dt>
            <dd>
              <bdi dir="ltr">{duration(next.msLeft)}</bdi>
            </dd>
          </div>
        ) : null}
        {overlap ? (
          <div>
            <dt>{t('overlap')}</dt>
            <dd>
              <bdi dir="ltr">{duration(overlap.msLeft)}</bdi>
            </dd>
          </div>
        ) : null}
        <div>
          <dt>{t('liquidity')}</dt>
          <dd>
            <meter className={styles.meter} min={0} max={5} value={liquidity} />
            <span>{focus === 'crypto' && !liquidity ? '24/7' : t(`liqLevels.l${liquidity}`)}</span>
          </dd>
        </div>
      </dl>
    </div>
  );
}
