import styles from './BrandMark.module.css';

/** The fox only (no lettering). Used where space is tight, for example the collapsed sidebar rail. */
export function BrandMark() {
  return <span className={styles.mark} role="img" aria-label="FOXPIPO" />;
}
