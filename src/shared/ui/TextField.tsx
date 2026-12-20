import { useId } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';
import styles from './TextField.module.css';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  /** Visible label, always above the field. */
  label: string;
  /** Error text for this field. Sets the invalid state. */
  error?: string;
  /** Short help under the field. */
  hint?: string;
  /** Small control inside the field, at its end (for example the show-password button). */
  endAdornment?: ReactNode;
}

/** Labelled input with error and hint, wired for screen readers (label, aria-invalid, aria-describedby). */
export function TextField({ label, error, hint, endAdornment, className, ...rest }: TextFieldProps) {
  const id = useId();
  const describedBy =
    [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cx(styles.field, className)}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={styles.control}>
        <input
          {...rest}
          id={id}
          className={cx(styles.input, endAdornment ? styles.withAdornment : false)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        />
        {endAdornment ? <span className={styles.adornment}>{endAdornment}</span> : null}
      </div>
      {hint ? (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
