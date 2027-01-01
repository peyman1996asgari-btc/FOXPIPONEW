import { useTranslation } from 'react-i18next';
import type { TimelineDesign } from '@/core/site/config';
import { cx } from '@/shared/ui';
import type { SessionState, Snapshot } from '../logic/sessions';
import { clockLabel, duration } from '../logic/time';
import styles from './sessions.module.css';

const HOURS = [0, 4, 8, 12, 16, 20, 24];
const DAY_HOURS = Array.from({ length: 24 }, (_, h) => h);
const WEIGHT = { sydney: 1, tokyo: 2, frankfurt: 3, london: 4, newyork: 4 } as const;

const covers = (s: SessionState, hour: number) => {
  const pct = ((hour + 0.5) / 24) * 100;
  return s.bars.some((b) => pct >= b.from && pct < b.from + b.size);
};

const pad = (h: number) => String(h).padStart(2, '0');

/** Which markets trade right now, said in words above every design. */
function ActiveNow({ snapshot }: { snapshot: Snapshot }) {
  const { t } = useTranslation('sessions');
  return (
    <p className={styles.activeNow} dir="auto">
      <span>{t('activeNow')}</span>
      {snapshot.active.length ? (
        snapshot.sessions
          .filter((s) => s.open)
          .map((s) => (
            <strong key={s.id} className={cx(styles.activeChip, styles[s.id])}>
              {t(`names.${s.id}`)}
            </strong>
          ))
      ) : (
        <strong>{t('none')}</strong>
      )}
    </p>
  );
}

function Axis() {
  return (
    <div className={styles.axis} aria-hidden="true">
      {HOURS.map((h) => (
        <span key={h}>{pad(h)}</span>
      ))}
    </div>
  );
}

function Bands({ snapshot }: { snapshot: Snapshot }) {
  const { t } = useTranslation('sessions');
  return (
    <>
      <div className={styles.plot}>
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
              </span>
              <span className={styles.srOnly}>{t(s.open ? 'open' : 'closed')}</span>
            </li>
          ))}
        </ul>
        {/* One line through every market, so "now" is read at a glance. */}
        <div className={styles.nowLayer} aria-hidden="true">
          <span className={styles.nowLine} style={{ insetInlineStart: `${snapshot.nowAt}%` }}>
            <b>{t('now')}</b>
          </span>
        </div>
      </div>
      <Axis />
    </>
  );
}

function Blocks({ snapshot }: { snapshot: Snapshot }) {
  const { t } = useTranslation('sessions');
  const current = Math.floor((snapshot.nowAt / 100) * 24);
  return (
    <>
      <ul className={styles.rows}>
        {snapshot.sessions.map((s) => (
          <li key={s.id} className={cx(styles.row, styles[s.id], s.open && styles.live)}>
            <span className={styles.rowName} dir="auto">
              {t(`names.${s.id}`)}
            </span>
            <span className={styles.cells} aria-hidden="true">
              {DAY_HOURS.map((h) => (
                <i key={h} className={cx(covers(s, h) && styles.on, h === current && styles.nowCell)} />
              ))}
            </span>
            <span className={styles.srOnly}>{t(s.open ? 'open' : 'closed')}</span>
          </li>
        ))}
      </ul>
      <Axis />
    </>
  );
}

/** How busy each hour of the day is: the liquidity of the markets trading in it, added up. */
function Heat({ snapshot }: { snapshot: Snapshot }) {
  const { t } = useTranslation('sessions');
  const current = Math.floor((snapshot.nowAt / 100) * 24);
  const sums = DAY_HOURS.map((h) =>
    snapshot.sessions.reduce((sum, s) => sum + (covers(s, h) ? WEIGHT[s.id] : 0), 0),
  );
  const top = Math.max(1, ...sums);
  return (
    <>
      <p className={styles.muted} dir="auto">
        {t('heatHint')}
      </p>
      <ol className={styles.heat}>
        {sums.map((sum, h) => (
          <li
            key={h}
            className={cx(h === current && styles.nowBar)}
            style={{ blockSize: `${8 + (sum / top) * 92}%`, opacity: 0.35 + (sum / top) * 0.65 }}
            aria-label={`${pad(h)}:00 ${Math.round((sum / top) * 100)}%`}
          />
        ))}
      </ol>
      <Axis />
    </>
  );
}

function Rows({ snapshot, tz }: { snapshot: Snapshot; tz: string }) {
  const { t } = useTranslation('sessions');
  return (
    <ul className={styles.agenda} dir="auto">
      {[...snapshot.sessions]
        .sort((a, b) => Number(b.open) - Number(a.open) || a.msLeft - b.msLeft)
        .map((s) => (
          <li key={s.id} className={cx(styles[s.id], s.open && styles.agendaOpen)}>
            <strong>{t(`names.${s.id}`)}</strong>
            <bdi dir="ltr">
              {clockLabel(s.start, tz)} – {clockLabel(s.end, tz)}
            </bdi>
            <span>
              {t(s.open ? 'closesIn' : 'opensIn')}: <bdi dir="ltr">{duration(s.msLeft)}</bdi>
            </span>
          </li>
        ))}
    </ul>
  );
}

/** The displayed day in the chosen design. Time always runs left to right, in both languages. */
export function Timeline({
  snapshot,
  tz,
  design,
}: {
  snapshot: Snapshot;
  tz: string;
  design: TimelineDesign;
}) {
  const { t } = useTranslation('sessions');
  return (
    <figure className={styles.timeline} dir="ltr" aria-label={t('timeline')} data-design={design}>
      <ActiveNow snapshot={snapshot} />
      {design === 'blocks' ? (
        <Blocks snapshot={snapshot} />
      ) : design === 'heat' ? (
        <Heat snapshot={snapshot} />
      ) : design === 'list' ? (
        <Rows snapshot={snapshot} tz={tz} />
      ) : (
        <Bands snapshot={snapshot} />
      )}
    </figure>
  );
}
