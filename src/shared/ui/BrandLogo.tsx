import { useState } from 'react';
import { cx } from './cx';
import styles from './BrandLogo.module.css';

export interface BrandLogoProps {
  /** Plays the logomotion (the fox glides in, eats FOX and lands next to PIPO). Without it the end state is shown. */
  animate?: boolean;
  size?: 'md' | 'sm';
  /** Change this value to replay the animation from outside (for example when an intro finishes). */
  replayToken?: number;
  className?: string;
}

/** FOXPIPO lockup. Clicking it replays the animation when animate is true. */
export function BrandLogo({ animate = false, size = 'md', replayToken = 0, className }: BrandLogoProps) {
  const [run, setRun] = useState(0);
  return (
    <div
      key={`${run}-${replayToken}`}
      className={cx(styles.brand, size === 'sm' && styles.small, animate && styles.play, className)}
      role="img"
      aria-label="FOXPIPO"
      onClick={animate ? () => setRun((n) => n + 1) : undefined}
    >
      <span className={styles.logo} />
      <span className={styles.word}>
        <span className={styles.wordInner}>FOX</span>
      </span>
      <span className={styles.pipo}>PIPO</span>
    </div>
  );
}
