import type { ReactNode } from 'react';
import { Slot } from '@/core/modules';
import { IconButton } from '@/shared/ui';
import styles from './TopbarEnd.module.css';

export interface TopbarEndProps {
  controls: ReactNode;
  notificationsLabel: string;
  profileLabel: string;
}

/** Right side of the app and admin top bars: controls slot, notifications bell and avatar (both inactive until their modules exist). */
export function TopbarEnd({ controls, notificationsLabel, profileLabel }: TopbarEndProps) {
  return (
    <div className={styles.end}>
      <Slot id="topbar.end" />
      {controls}
      <IconButton label={notificationsLabel} icon="bell" disabled />
      <IconButton label={profileLabel} icon="user" disabled />
    </div>
  );
}
