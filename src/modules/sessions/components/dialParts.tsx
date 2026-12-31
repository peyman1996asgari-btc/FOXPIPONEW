/** Pieces every analog design shares: the geometry, the countdown in the middle and the news marks on the face. */
import { useTranslation } from 'react-i18next';
import { useFocus } from '@/shared/market/focus';
import { cx } from '@/shared/ui';
import type { EconEvent } from '../logic/news';
import type { Snapshot } from '../logic/sessions';
import { duration, parts } from '../logic/time';
import styles from './classic.module.css';

export const C = 180;

export function polar(r: number, deg: number): [number, number] {
  const a = ((deg - 90) * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
}

export function arcPath(r: number, from: number, to: number): string {
  const end = Math.max(to, from + 0.3);
  const [x0, y0] = polar(r, from);
  const [x1, y1] = polar(r, Math.min(end, from + 359.9));
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${end - from > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export interface DialProps {
  snapshot: Snapshot;
  tz: string;
  /** Releases to mark on the face. */
  news: EconEvent[];
  onNews: (event: EconEvent) => void;
}

export function timeText(ms: number, tz: string): string {
  const p = parts(ms, tz);
  return [p.h, p.mi, p.s].map((n) => String(n).padStart(2, '0')).join(':');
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

export function DialCenter({ snapshot, tz }: { snapshot: Snapshot; tz: string }) {
  const { t, i18n } = useTranslation('sessions');
  const focus = useFocus();
  const { next, liquidity } = snapshot;
  const date = new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'fa-IR-u-ca-gregory-nu-latn', {
    timeZone: tz,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(snapshot.now);
  return (
    <div className={styles.center}>
      <span className={styles.date}>{date}</span>
      <span className={styles.label}>
        {next ? t(next.type === 'open' ? 'dialOpens' : 'dialCloses', { name: t(`names.${next.id}`) }) : ''}
      </span>
      <bdi className={styles.countdown} dir="ltr">
        {next ? duration(next.msLeft) : '--:--:--'}
      </bdi>
      <Level value={liquidity} />
      <span className={styles.levelText}>
        {focus === 'crypto' && liquidity === 0 ? '24/7' : t(`liqLevels.l${liquidity}`)}
      </span>
    </div>
  );
}

/** A dot at the hour of each release. A published result shows a tick. */
export function NewsMarks({
  news,
  angle,
  radius,
  onNews,
}: {
  news: EconEvent[];
  angle: (at: number) => number;
  radius: number;
  onNews: (event: EconEvent) => void;
}) {
  return (
    <>
      {news.map((e) => {
        const [x, y] = polar(radius, angle(e.at));
        return (
          <g
            key={e.id}
            className={cx(styles.newsMark, e.importance === 3 && styles.newsHigh)}
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
            onClick={() => onNews(e)}
          >
            <circle className={styles.newsHit} r={11} />
            <circle r={6} />
            <text>{e.actual !== null ? '✓' : '!'}</text>
          </g>
        );
      })}
    </>
  );
}
