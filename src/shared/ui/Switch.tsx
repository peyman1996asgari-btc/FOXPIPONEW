import { useId } from 'react';
import type { InputHTMLAttributes } from 'react';
import { cx } from './cx';
import styles from './Switch.module.css';

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type' | 'role'> {
  /** Visible label. */
  label: string;
  /** Short help under the label. */
  hint?: string;
}

/** On/off setting. A real checkbox with role="switch", so keyboard and screen readers work without extra code. */
export function Switch({ label, hint, className, ...rest }: SwitchProps) {
  const id = useId();
  return (
    <div className={cx(styles.row, className)}>
      <div className={styles.text}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        {hint ? (
          <p id={`${id}-hint`} className={styles.hint}>
            {hint}
          </p>
        ) : null}
      </div>
      <input
        {...rest}
        id={id}
        type="checkbox"
        role="switch"
        className={styles.input}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
    </div>
  );
}
