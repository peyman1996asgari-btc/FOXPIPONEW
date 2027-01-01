import { useTranslation } from 'react-i18next';
import { cx } from '@/shared/ui';
import type { SessionState } from '../logic/sessions';
import { parts } from '../logic/time';
import { C, DialCenter, NewsMarks, arcPath, polar, timeText } from './dialParts';
import type { DialProps } from './dialParts';
import { MARKS } from './marks';
import styles from './classic.module.css';

const ORBITS = [140, 124, 108, 92, 76];
const hours = (n: number) => Array.from({ length: n }, (_, i) => i);
const inBar = (s: SessionState, pct: number) => s.bars.some((b) => pct >= b.from && pct < b.from + b.size);

/** Each market is a planet on its own orbit: at "now" while it trades, waiting at its opening hour otherwise. */
export function OrbitDial({ snapshot, tz, news, onNews }: DialProps) {
  const { t } = useTranslation('sessions');
  const { nowAt, active } = snapshot;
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
        {hours(8).map((i) => {
          const [x, y] = polar(163, i * 45);
          return (
            <text key={i} x={x} y={y} className={cx(styles.hour, i % 2 === 0 && styles.major)}>
              {String(i * 3 || 24).padStart(2, '0')}
            </text>
          );
        })}
        {snapshot.sessions.map((s, i) => {
          const r = ORBITS[i]!;
          const waiting = s.bars.find((b) => b.from > nowAt) ?? s.bars[0];
          const [px, py] = polar(r, (s.open ? nowAt : (waiting?.from ?? 0)) * 3.6);
          return (
            <g key={s.id} className={cx(styles.ring, styles[s.id], s.open && styles.open)}>
              <circle cx={C} cy={C} r={r} className={styles.orbit} />
              {s.bars.map((b) => (
                <path
                  key={b.from}
                  d={arcPath(r, b.from * 3.6, (b.from + b.size) * 3.6)}
                  className={styles.trail}
                />
              ))}
              <g className={styles.planet} transform={`translate(${px.toFixed(1)} ${py.toFixed(1)})`}>
                {s.open ? <circle r={12} className={styles.halo} /> : null}
                <circle r={8} />
                <text>{MARKS[s.id]}</text>
              </g>
            </g>
          );
        })}
        <g className={styles.needle} transform={`rotate(${(nowAt * 3.6).toFixed(2)} ${C} ${C})`}>
          <line x1={C} y1={C - 54} x2={C} y2={C - 150} className={styles.faint} />
        </g>
        <circle cx={C} cy={C} r={58} className={styles.hub} />
        <NewsMarks news={news} angle={dayAngle} radius={152} onNews={onNews} />
      </svg>
      <DialCenter snapshot={snapshot} tz={tz} />
    </div>
  );
}

/**
 * A 12-hour watch with hands. The rings show what trades during the next twelve hours, so the hour hand walks into
 * each coloured arc as that market opens.
 */
export function WatchDial({ snapshot, tz, news, onNews }: DialProps) {
  const { t } = useTranslation('sessions');
  const p = parts(snapshot.now, tz);
  const HOUR = 3_600_000;
  const hourAngle = ((p.h % 12) + p.mi / 60) * 30;
  const angleAt = (at: number) => hourAngle + ((at - snapshot.now) / HOUR) * 30;
  const ahead = news.filter((e) => e.at >= snapshot.now && e.at < snapshot.now + 11.5 * HOUR);
  const hand = (deg: number, length: number, className: string | undefined) => {
    const [x, y] = polar(length, deg);
    const [bx, by] = polar(14, deg + 180);
    return <line x1={bx} y1={by} x2={x} y2={y} className={className} />;
  };
  return (
    <div className={cx(styles.dial, styles.watch, snapshot.active.length > 0 && styles.live)}>
      <svg
        className={styles.svg}
        viewBox="0 0 360 360"
        role="img"
        aria-label={t('dialLabel', { time: timeText(snapshot.now, tz) })}
      >
        <circle cx={C} cy={C} r={178} className={styles.face} />
        <circle cx={C} cy={C} r={170} className={styles.bezel} />
        {hours(60).map((m) => {
          const [x1, y1] = polar(m % 5 === 0 ? 156 : 161, m * 6);
          const [x2, y2] = polar(165, m * 6);
          return (
            <line
              key={m}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              className={cx(styles.tick, m % 5 === 0 && styles.major)}
            />
          );
        })}
        {hours(12).map((h) => {
          const [x, y] = polar(143, h * 30);
          return (
            <text key={h} x={x} y={y} className={cx(styles.numeral, h % 3 === 0 && styles.major)}>
              {h || 12}
            </text>
          );
        })}
        {snapshot.sessions.map((s, i) => {
          const r = 126 - i * 9;
          const from = s.open ? snapshot.now : s.start;
          const to = Math.min(s.end, snapshot.now + 11.9 * HOUR);
          return (
            <g key={s.id} className={cx(styles.ring, styles[s.id], s.open && styles.open)}>
              <circle cx={C} cy={C} r={r} className={styles.track} strokeWidth={6} />
              {to > from ? (
                <path d={arcPath(r, angleAt(from), angleAt(to))} className={styles.arc} strokeWidth={6} />
              ) : null}
            </g>
          );
        })}
        <NewsMarks news={ahead} angle={angleAt} radius={158} onNews={onNews} />
        {hand(hourAngle, 76, styles.hourHand)}
        {hand(p.mi * 6 + p.s / 10, 112, styles.minuteHand)}
        {hand(p.s * 6, 128, styles.secondHand)}
        <circle cx={C} cy={C} r={6} className={styles.pin} />
      </svg>
      <div className={styles.below}>
        <DialCenter snapshot={snapshot} tz={tz} />
      </div>
    </div>
  );
}

/** A radar: one sector per market, lit while it trades, with a sweep going round. */
export function RadarDial({ snapshot, tz, news, onNews }: DialProps) {
  const { t } = useTranslation('sessions');
  const { nowAt } = snapshot;
  const dayAngle = (at: number) => (nowAt + ((at - snapshot.now) / 86_400_000) * 100) * 3.6;
  return (
    <div className={cx(styles.dial, snapshot.active.length > 0 && styles.live)}>
      <svg
        className={styles.svg}
        viewBox="0 0 360 360"
        role="img"
        aria-label={t('dialLabel', { time: timeText(snapshot.now, tz) })}
      >
        <circle cx={C} cy={C} r={178} className={styles.face} />
        {[150, 116, 82].map((r) => (
          <circle key={r} cx={C} cy={C} r={r} className={styles.rim} />
        ))}
        {snapshot.sessions.map((s, i) => {
          const from = i * 72 + 2;
          const [lx, ly] = polar(133, from + 34);
          const [ax, ay] = polar(150, from);
          const [bx, by] = polar(150, from + 68);
          // The sector fills outwards as the session goes by.
          const soon = !s.open && (inBar(s, nowAt + 100 / 24) || s.msLeft < 3_600_000);
          return (
            <g key={s.id} className={cx(styles.ring, styles[s.id], s.open && styles.open)}>
              <path
                d={`M${C} ${C}L${ax.toFixed(1)} ${ay.toFixed(1)}A150 150 0 0 1 ${bx.toFixed(1)} ${by.toFixed(1)}Z`}
                className={cx(styles.sector, soon && styles.soon)}
              />
              <text x={lx} y={ly} className={styles.sectorName}>
                {t(`names.${s.id}`)}
              </text>
            </g>
          );
        })}
        <g className={styles.sweep}>
          <path
            d={`M${C} ${C}L${C} 30A150 150 0 0 1 ${polar(150, 34)[0].toFixed(1)} ${polar(150, 34)[1].toFixed(1)}Z`}
          />
        </g>
        {Array.from({ length: 24 }, (_, h) => {
          const [x1, y1] = polar(150, h * 15);
          const [x2, y2] = polar(156, h * 15);
          return (
            <line
              key={h}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              className={cx(styles.tick, h % 6 === 0 && styles.major)}
            />
          );
        })}
        {[0, 6, 12, 18].map((h) => {
          const [x, y] = polar(166, h * 15);
          return (
            <text key={h} x={x} y={y} className={cx(styles.hour, styles.major)}>
              {String(h || 24).padStart(2, '0')}
            </text>
          );
        })}
        <g className={styles.needle} transform={`rotate(${(nowAt * 3.6).toFixed(2)} ${C} ${C})`}>
          <circle cx={C} cy={C - 153} r={5} />
        </g>
        <circle cx={C} cy={C} r={60} className={styles.hub} />
        <NewsMarks news={news} angle={dayAngle} radius={150} onNews={onNews} />
      </svg>
      <DialCenter snapshot={snapshot} tz={tz} />
    </div>
  );
}
