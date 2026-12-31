import { useTranslation } from 'react-i18next';
import { cx } from '@/shared/ui';
import { C, DialCenter, NewsMarks, arcPath, polar, timeText } from './dialParts';
import type { DialProps } from './dialParts';
import { MARKS } from './marks';
import styles from './classic.module.css';

/** The 24-hour analog dial of 0.17.4.3: one ring per session, a needle for now and the countdown in the middle. */
const RINGS = [138, 121, 104, 87, 70];
const WIDTH = 11;
const HOURS = Array.from({ length: 24 }, (_, h) => h);

export function ClassicDial({ snapshot, tz, news, onNews }: DialProps) {
  const { t } = useTranslation('sessions');
  const { active, nowAt } = snapshot;
  const dayAngle = (at: number) => (nowAt + ((at - snapshot.now) / 86_400_000) * 100) * 3.6;

  return (
    <div className={cx(styles.dial, active.length > 0 && styles.live)}>
      <svg
        className={styles.svg}
        viewBox="0 0 360 360"
        role="img"
        aria-label={t('dialLabel', { time: timeText(snapshot.now, tz) })}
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
        <NewsMarks news={news} angle={dayAngle} radius={155} onNews={onNews} />
      </svg>
      <DialCenter snapshot={snapshot} tz={tz} />
    </div>
  );
}
