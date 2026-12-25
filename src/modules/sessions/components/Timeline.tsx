import { useTranslation } from 'react-i18next';
import { cx } from '@/shared/ui';
import type { Snapshot } from '../logic/sessions';
import styles from './sessions.module.css';

const HOURS = [0, 4, 8, 12, 16, 20, 24];

/** The displayed day as one band per session. Time always runs left to right, in both languages. */
export function Timeline({ snapshot }: { snapshot: Snapshot }) {
  const { t } = useTranslation('sessions');
  return (
    <figure className={styles.timeline} dir="ltr" aria-label={t('timeline')}>
      <ul className={styles.rows}>
        {snapshot.sessions.map((s) => (
          <li key={s.id} className={cx(styles.row, styles[s.id], s.open && styles.live)}>
            <span className={styles.rowName} dir="auto">
              {t(`names.${s.id}`)}
            </span>
            <span className={styles.track}>
              {s.bars.map((b) => (
                <span
                  key={b.from}
                  className={styles.bar}
                  style={{ insetInlineStart: `${b.from}%`, inlineSize: `${b.size}%` }}
                />
              ))}
              <span className={styles.nowLine} style={{ insetInlineStart: `${snapshot.nowAt}%` }} />
            </span>
            <span className={styles.srOnly}>{t(s.open ? 'open' : 'closed')}</span>
          </li>
        ))}
      </ul>
      <div className={styles.axis} aria-hidden="true">
        {HOURS.map((h) => (
          <span key={h}>{String(h).padStart(2, '0')}</span>
        ))}
      </div>
    </figure>
  );
}
