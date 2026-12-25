import { useTranslation } from 'react-i18next';
import { Notice } from '@/shared/ui';
import { newYorkPhase } from '../logic/sessions';
import type { Snapshot } from '../logic/sessions';
import { clockLabel, duration, gmtLabel } from '../logic/time';
import styles from './sessions.module.css';

/** The big clock, what is open, and the countdown to the next event. */
export function Clock({ snapshot, tz }: { snapshot: Snapshot; tz: string }) {
  const { t } = useTranslation('sessions');
  const { next, active, overlap, liquidity, rule } = snapshot;
  const phase = newYorkPhase(snapshot);
  return (
    <div className={styles.clock}>
      <div className={styles.head}>
        <p className={styles.time}>
          <bdi dir="ltr">{clockLabel(snapshot.now, tz, true)}</bdi>
          <small dir="ltr">{gmtLabel(tz, snapshot.now)}</small>
        </p>
        <p className={styles.status}>
          {active.length ? active.map((id) => t(`names.${id}`)).join('، ') : t('weekend')}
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
            <span>{t(`liqLevels.l${liquidity}`)}</span>
          </dd>
        </div>
      </dl>
      {phase ? <Notice tone="warning">{t(`ny.${phase}`)}</Notice> : null}
      {rule !== 'off' ? (
        <Notice tone={rule === 'ok' ? 'success' : 'warning'}>{t(`rule_${rule}`)}</Notice>
      ) : null}
    </div>
  );
}
