import type { CSSProperties } from 'react';
import { cx } from './cx';
import styles from './Skeleton.module.css';

export interface SkeletonProps {
  /** Any CSS length, for example "60%" or "120px". Defaults to the full width. */
  width?: string;
  /** Any CSS length. Defaults to one text line. */
  height?: string;
  className?: string;
}

/** Placeholder block for loading states. Decorative, so it is hidden from assistive technology. */
export function Skeleton({ width = '100%', height = '1em', className }: SkeletonProps) {
  const style: CSSProperties = { inlineSize: width, blockSize: height };
  return <span className={cx(styles.skeleton, className)} style={style} aria-hidden="true" />;
}
