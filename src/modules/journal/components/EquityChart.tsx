import styles from './journal.module.css';

const W = 600;
const H = 160;

/** Running result, trade by trade. Time runs left to right in both languages. */
export function EquityChart({ points, label }: { points: number[]; label: string }) {
  const series = [0, ...points];
  const low = Math.min(...series);
  const high = Math.max(...series);
  const span = high - low || 1;
  const x = (i: number) => (i / Math.max(1, series.length - 1)) * W;
  const y = (v: number) => H - 8 - ((v - low) / span) * (H - 16);
  const line = series.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const up = series[series.length - 1]! >= 0;
  return (
    <svg
      className={up ? styles.chartUp : styles.chartDown}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
    >
      <line className={styles.zero} x1="0" x2={W} y1={y(0)} y2={y(0)} />
      <polygon className={styles.area} points={`0,${y(0)} ${line} ${W},${y(0)}`} />
      <polyline className={styles.line} points={line} />
    </svg>
  );
}
