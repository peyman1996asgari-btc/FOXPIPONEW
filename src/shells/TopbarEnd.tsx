import { Slot } from '@/core/modules';
import styles from './TopbarEnd.module.css';

/** Right side of the app and admin top bars. Everything in it (language, theme, alerts bell, avatar, sign-out) is put there by modules through the topbar.end slot. */
export function TopbarEnd() {
  return (
    <div className={styles.end}>
      <Slot id="topbar.end" />
    </div>
  );
}
