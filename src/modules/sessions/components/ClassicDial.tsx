import { useTranslation } from 'react-i18next';
import { cx } from '@/shared/ui';
import type { Snapshot } from '../logic/sessions';
import { duration, parts } from '../logic/time';
import { MARKS } from './marks';
import styles from './classic.module.css';

/** The 24-hour analog dial of 0.17.4.3: one ring per session, a needle for now and the countdown in the middle. */
const C = 180;
const RINGS = [138, 121, 104, 87, 70];
const WIDTH = 11;

function polar(r: number, deg: number): [number, number] {
  const a = ((deg - 90) * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
}

export function arcPath(r: number, from: number, to: number): string {
  const end = Math.max(to, from + 0.3);
  const [x0, y0] = polar(r, from);
  const [x1, y1] = polar(r, Math.min(end, from + 359.9));
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${end - from > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

const HOURS = Array.from({ length: 24 }, (_, h) => h);

export function ClassicDial({ snapshot, tz }: { snapshot: Snapshot; tz: string }) {
  const { t, i18n } = useTranslation('sessions');
  const { next, liquidity, active, nowAt } = snapshot;
  const now = parts(snapshot.now, tz);
  const date = new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'fa-IR-u-ca-gregory-nu-latn', {
    timeZone: tz,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(snapshot.now);
  const clock = [now.h, now.mi, now.s].map((n) => String(n).padStart(2, '0')).join(':');

  return (
    <div className={cx(styles.dial, active.length > 0 && styles.live)}>
      <svg
        className={styles.svg}
        viewBox="0 0 360 360"
        role="img"
        aria-label={t('dialLabel', { time: clock })}
      >
        <circle cx={C} cy={C} r={178} className={styles.face} />
        <circle cx={C} cy={C} r={150} className={styles.rim} />
        {HOURS.map((h) => {
          const major = h % 6 === 0;
          const [x1, y1] = polar(major ? 143 : 146, h * 15);
          const [x2, y2] = polar(150, h * 15);
          const [tx, ty] = polar(163, h * 15);
          return (
            <g key={h}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} className={cx(styles.tick, major && styles.major)} />
              <text x={tx} y={ty} className={cx(styles.hour, major && styles.major)}>
                {h === 0 ? '24' : String(h).padStart(2, '0')}
              </text>
            </g>
          );
        })}
        {snapshot.sessions.map((s, i) => {
          const r = RINGS[i]!;
          return (
            <g key={s.id} className={cx(styles.ring, styles[s.id], s.open && styles.open)}>
              <circle cx={C} cy={C} r={r} className={styles.track} strokeWidth={WIDTH} />
              {s.bars.map((b) => {
                const from = b.from * 3.6;
                const to = (b.from + b.size) * 3.6;
                const [bx, by] = polar(r, from);
                return (
                  <g key={b.from}>
                    <path d={arcPath(r, from, to)} className={styles.arc} strokeWidth={WIDTH} />
                    {s.open && nowAt > b.from && nowAt < b.from + b.size ? (
                      <path d={arcPath(r, from, nowAt * 3.6)} className={styles.done} strokeWidth={WIDTH} />
                    ) : null}
                    <g className={styles.mark} transform={`translate(${bx.toFixed(1)} ${by.toFixed(1)})`}>
                      <circle r={6.6} />
                      <text>{MARKS[s.id]}</text>
                    </g>
                  </g>
                );
              })}
            </g>
          );
        })}
        <g className={styles.needle} transform={`rotate(${(nowAt * 3.6).toFixed(2)} ${C} ${C})`}>
          <line x1={C} y1={C - 54} x2={C} y2={C - 152} />
          <circle cx={C} cy={C - 152} r={3.6} />
        </g>
        <circle cx={C} cy={C} r={53} className={styles.hub} />
      </svg>
      <div className={styles.center}>
        <span className={styles.date}>{date}</span>
        <span className={styles.label}>
          {next ? t(next.type === 'open' ? 'dialOpens' : 'dialCloses', { name: t(`names.${next.id}`) }) : ''}
        </span>
        <bdi className={styles.countdown} dir="ltr">
          {next ? duration(next.msLeft) : '--:--:--'}
        </bdi>
        <Level value={liquidity} />
        <span className={styles.levelText}>{t(`liqLevels.l${liquidity}`)}</span>
      </div>
    </div>
  );
}

export function Level({ value }: { value: number }) {
  return (
    <span className={styles.level} aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => (
        <i key={i} className={i <= value ? styles.on : undefined} />
      ))}
    </span>
  );
}
