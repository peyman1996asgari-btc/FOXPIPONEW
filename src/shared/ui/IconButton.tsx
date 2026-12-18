import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon } from '@/shared/icons';
import type { IconName } from '@/shared/icons';
import { cx } from './cx';
import styles from './IconButton.module.css';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Accessible name. Required because the button has no visible text. */
  label: string;
  icon?: IconName;
  /** Short text shown instead of an icon (for example a language code). */
  text?: ReactNode;
  flip?: boolean;
}

export function IconButton({
  label,
  icon,
  text,
  flip,
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-label={label}
      title={label}
      className={cx(styles.iconButton, className)}
    >
      {icon ? <Icon name={icon} flip={flip} /> : text}
    </button>
  );
}
