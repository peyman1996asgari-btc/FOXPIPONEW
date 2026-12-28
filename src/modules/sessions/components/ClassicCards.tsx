import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@/shared/ui';
import type { SessionId, SessionState, Snapshot } from '../logic/sessions';
import { clockLabel, duration } from '../logic/time';
import { Level } from './ClassicDial';
import { MARKS } from './marks';
import styles from './classic.module.css';

const LIQUIDITY: Record<SessionId, number> = { sydney: 1, tokyo: 2, frankfurt: 3, london: 4, newyork: 4 };

const progress = (s: SessionState, now: number) =>
  s.open ? Math.min(100, Math.max(0, ((now - s.start) / (s.end - s.start)) * 100)) : 0;

/** The session cards of 0.17.4.3: hours, state, countdown and progress; a tap shows behaviour and liquidity. */
export function ClassicCards({ snapshot, tz, focus }: { snapshot: Snapshot; tz: string; focus: string }) {
  const { t } = useTranslation('sessions');
  const [open, setOpen] = useState<SessionId | null>(null);
  return (
    <ul className={styles.cards}>
      {snapshot.sessions.map((s) => (
        <li key={s.id} className={cx(styles.card, styles[s.id], s.open && styles.isOpen)}>
          <button
            type="button"
            className={styles.cardHead}
            aria-expanded={open === s.id}
            onClick={() => setOpen(open === s.id ? null : s.id)}
          >
            <span className={styles.badge} aria-hidden="true">
              {MARKS[s.id]}
            </span>
            <span className={styles.name}>
              <b>{t(`names.${s.id}`)}</b>
              <small dir="ltr">
                {clockLabel(s.start, tz)} – {clockLabel(s.end, tz)}
              </small>
            </span>
            <span className={styles.state}>{t(s.open ? 'open' : 'closed')}</span>
          </button>
          <p className={styles.until}>
            {t(s.open ? 'closesIn' : 'opensIn')}: <bdi dir="ltr">{duration(s.msLeft)}</bdi>
          </p>
          <span className={styles.bar} aria-hidden="true">
            <span style={{ inlineSize: `${progress(s, snapshot.now)}%` }} />
          </span>
          {open === s.id ? (
            <div className={styles.more}>
              <p>
                {t('liquidity')} <Level value={LIQUIDITY[s.id]} />
              </p>
              <p>{t(`behaviorText.${s.id}.${focus}`)}</p>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
