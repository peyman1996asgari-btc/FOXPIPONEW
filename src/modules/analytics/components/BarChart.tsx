import styles from './analytics.module.css';

export interface BarPoint {
  label: string;
  value: number;
}

export interface BarChartProps {
  title: string;
  points: BarPoint[];
  /** Spoken summary for screen readers; the exact numbers are in the table next to the chart. */
  summary: string;
}

const W = 600;
const H = 160;
const PAD = 4;

/** Plain SVG bar chart. One colour, zero baseline, no decoration; the values are also available as a table. */
export function BarChart({ title, points, summary }: BarChartProps) {
  const max = Math.max(1, ...points.map((p) => p.value));
  const slot = (W - PAD * 2) / Math.max(1, points.length);
  const bar = Math.max(1, slot * 0.7);
  const every = Math.ceil(points.length / 8);
  return (
    <figure className={styles.figure}>
      <figcaption className={styles.caption}>{title}</figcaption>
      <svg
        viewBox={`0 0 ${W} ${H + 24}`}
        className={styles.chart}
        role="img"
        aria-label={`${title}. ${summary}`}
        focusable="false"
      >
        <line x1={PAD} x2={W - PAD} y1={H} y2={H} stroke="var(--color-border-subtle)" />
        {points.map((p, i) => {
          const h = (p.value / max) * (H - 8);
          const x = PAD + i * slot + (slot - bar) / 2;
          return (
            <g key={`${p.label}-${i}`}>
              <rect x={x} y={H - h} width={bar} height={h} rx="2" fill="var(--color-action-primary)">
                <title>{`${p.label}: ${p.value}`}</title>
              </rect>
              {i % every === 0 ? (
                <text
                  x={x + bar / 2}
                  y={H + 16}
                  textAnchor="middle"
                  fontSize="11"
                  fill="var(--color-text-secondary)"
                >
                  {p.label}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      <details className={styles.details}>
        <summary>{`${title}`}</summary>
        <table className={styles.table}>
          <tbody>
            {points.map((p, i) => (
              <tr key={`${p.label}-${i}`}>
                <th scope="row" dir="ltr">
                  {p.label}
                </th>
                <td dir="ltr">{p.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
