import { Slot } from '@/core/modules';
import { IconButton } from '@/shared/ui';
import styles from './TopbarEnd.module.css';

export interface TopbarEndProps {
  notificationsLabel: string;
  profileLabel: string;
}

/** Right side of the app and admin top bars: language and theme slot, notifications bell and avatar (both inactive until their modules exist). */
export function TopbarEnd({ notificationsLabel, profileLabel }: TopbarEndProps) {
  return (
    <div className={styles.end}>
      <Slot id="topbar.end" />
      <IconButton label={notificationsLabel} icon="bell" disabled />
      <IconButton label={profileLabel} icon="user" disabled />
    </div>
  );
}
