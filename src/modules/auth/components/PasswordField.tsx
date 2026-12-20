import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/icons';
import { TextField } from '@/shared/ui';
import type { TextFieldProps } from '@/shared/ui';
import styles from './auth.module.css';

/** Password input with its own show/hide button. Every field keeps its own state. */
export function PasswordField(props: Omit<TextFieldProps, 'type' | 'endAdornment'>) {
  const { t } = useTranslation('auth');
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      dir="ltr"
      endAdornment={
        <button
          type="button"
          className={styles.eye}
          aria-label={visible ? t('password.hide') : t('password.show')}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
        >
          <Icon name={visible ? 'eyeOff' : 'eye'} size={20} />
        </button>
      }
    />
  );
}
